---
id: L08
title: "Creational and behavioural patterns in modern C++"
subtopics: [ST14, ST16]
minutes: 45
prerequisites: [L06, L07]
---
# Creational and behavioural patterns in modern C++

> Toolchain: portable C++20 (MSVC `/std:c++20 /W4 /EHsc /permissive-`) · sources [S004, S005, S006, S011, S013]

The Gang-of-Four catalogue names problems that every large program meets: "make an object without naming its
class", "swap an algorithm at run time", "tell others that something happened" [S004]. The classic answers were
written for 1990s C++ with raw pointers and deep interface hierarchies. Modern C++ keeps the *intent* of each
pattern but implements it with smart pointers, `std::function`, lambdas and `std::variant` [S005][S011]. This
lesson shows the modern form of each, and the one pattern (singleton) you should mostly avoid [S013].

Recap from the prior course: `unique_ptr` owns exclusively, a lambda is an object with `operator()`, and
`std::variant` holds exactly one of a closed list of types. L06 showed `std::function` as type erasure and
`variant` + `visit` as closed polymorphism; here we put them to work.

## Objectives
By the end you can:
1. **Implement** a factory function and a name-to-creator registry that return `std::unique_ptr<Base>`.
2. **Compare** a fluent builder with a C++20 designated-initializer aggregate and choose between them.
3. **Explain** why the Core Guidelines advise against singletons and **replace** one with an injected dependency.
4. **Apply** strategy and command with `std::function`, and observer with an RAII subscription token.
5. **Build** a state machine with `std::variant` + `std::visit` and decide when class-based visitor is still the right choice.

## Theory

### 1. Factories and builders: creating without naming the class
A **factory** hides which concrete class gets created; the caller only sees the base interface [S004]. In modern
C++ the factory returns `std::unique_ptr<Base>`: R.20 says to use `unique_ptr`/`shared_ptr` to represent ownership,
and R.3/I.11 say a raw pointer is non-owning and must never transfer ownership [S013]. A `unique_ptr` return makes
"you own this" part of the type, cleans up on every path, and converts to `shared_ptr` if the caller needs sharing.

When the set of products is chosen at run time (by a name from a config file, say), a **registry** maps keys to
creator functions: `std::map<std::string, std::function<std::unique_ptr<Shape>()>>` [S005][S011]. New products are
added by registering one more lambda, without editing a `switch`. An unknown key returns `nullptr`, which the
caller must check.

A **builder** assembles an object step by step. The fluent form returns `*this` from each setter so calls chain:
`ReportBuilder{}.title("Q3").pages(12).build()` [S006][S005]. A builder earns its keep when construction needs
validation, derived values or a different final type. For a plain bundle of options, C++20 **designated
initializers** do the same job with zero code: `Report{.title = "Q3", .pages = 12}`; members you skip keep their
default member initializers (or are value-initialized, zero for scalars), and the designators must appear in
declaration order [S033]. The syntax works only for aggregates (no user-declared constructors, no private data) and
cannot be mixed with positional initializers in one list [S033].

▶ Check: L08-Q2, L08-Q3

### 2. Singleton: the pattern to avoid
A singleton is a class that guarantees one instance and offers global access to it [S004]. Core Guideline I.3
says to avoid singletons: they are global objects in disguise, so they create hidden dependencies (a function's
signature no longer shows what it uses), shared mutable state, order-of-initialisation problems and code that is
hard to test because the real instance cannot be replaced [S013]. I.3 is not an absolute ban: it asks you to
prefer explicit alternatives, mainly **passing the dependency in** (constructor or parameter) [S013].

Classic implementations add lifetime bugs of their own. A common older form keeps a static raw pointer, creates
the object lazily in `get()` and offers a "restart" helper that deletes the object without resetting the pointer,
leaving later `get()` calls with a dangling pointer [S004]. If you truly need one instance, the usual modern form
is a function-local static returned by reference (the "Meyers singleton") [S005][S006]; its initialisation is
thread-safe since C++11: if several threads reach the declaration at once, it is initialised exactly once and the
others wait [S025]. Only the initialisation is protected; later use of the object still needs its own
synchronisation [S025]. MSVC implements this by default since Visual Studio 2015 (`/Zc:threadSafeInit`) [S025]. Being thread-safe does not fix I.3's problems: the hidden dependency and the
untestable global remain [S013].

▶ Check: L08-Q1

### 3. Strategy: an algorithm you can swap
**Strategy** lets a class delegate one decision (pricing, sorting, compression) to an exchangeable object [S004].
The GoF form needs an abstract `Strategy` base, one subclass per algorithm, and a `Strategy*` member, whose
ownership is unclear when it is a raw pointer [S004][S013]. Modern C++ offers two lighter forms [S005][S011]:
- **run-time**: a `std::function<int(int)>` member. Any callable with that signature fits: a free function, a
  functor, or a **capturing lambda** that carries its own data (a coupon value). Cost: an indirect call and a
  possible allocation [S011].
- **compile-time**: the strategy as a template parameter (`template <class Pricing> class Cart`). The call can be
  inlined, but the choice is fixed per type and cannot change at run time [S005]. This is the same idea as
  policy-based design (L09).

▶ Check: L08-Q4

### 4. Command: requests as values, with undo
**Command** turns a request into an object that can be stored, queued, logged and undone [S004]. With lambdas a
command does not need a class hierarchy: a pair of callables is enough,
`struct Command { std::function<void()> run, undo; };`, and an editor keeps a `std::vector<Command>` as its undo
stack [S005][S011]. The rule that makes undo work: **each `run` captures whatever its `undo` needs** — the length of
the text it appended, or a copy of the state it overwrote. Undo pops from the back, so commands are reversed in
LIFO order.

▶ Check: L08-Q5

### 5. Observer: notifications without dangling pointers
**Observer** lets a subject notify any number of listeners [S004]. The classic form stores `Observer*` in a vector.
A raw pointer does not own and does not track lifetime [S013], so if an observer is destroyed without unregistering,
the next notification calls through a dangling pointer: undefined behaviour [S013][S005].

The modern fix ties the subscription's lifetime to an object: `subscribe()` returns an RAII **subscription token**
whose destructor unsubscribes [S005]. When the observer (or the token it holds as a member) goes out of scope, the
subject forgets it automatically. The token is move-only, like `unique_ptr`. A variant of the idea stores
`std::weak_ptr` to observers and skips expired ones [S004][S005]. The token itself must not outlive the subject;
in the example below the subject is created first, so it is destroyed last.
The same design ships in Boost.Signals2: `connect()` returns a `connection`, and `scoped_connection` is the RAII
wrapper that disconnects when it goes out of scope; slots can also be tied to `shared_ptr`-owned objects so they
disconnect when those expire [S029]. Leaving observers registered after they stop caring is known as the *lapsed
listener* problem [S030][S029]. In multithreaded code unsubscribing in the destructor is not enough, because a
notification may already be running on another thread; Griffiths also found `weak_ptr` lists added bookkeeping
without simplifying such designs [S028].

▶ Check: L08-Q7

### 6. State and Visitor with `std::variant`
**State** changes an object's behaviour when its internal state changes [S004]. The GoF form makes each state a
class derived from a `State` base. When the set of states is known and fixed, a modern alternative is a
`std::variant` of small state structs, with transitions written as `std::visit` over an overload set of lambdas
[S005][S011]. The compiler checks that every state is handled, because `visit` requires the callable to accept
every alternative [S011]; state-specific data (the current track number) lives in the struct, not in flags.

**Visitor** adds operations to a type hierarchy without editing the classes [S004]. Again there are two legitimate
designs [S005][S006][S011]:
- **`variant` + `visit`** — for a **closed** set of types. Adding an operation is one more visitor; adding a type
  means editing the variant and every visitor (the compiler finds them all).
- **class-based double dispatch** (`accept(Visitor&)` calling `visit(Concrete&)`) — for an **open** hierarchy where
  other modules add new classes and you cannot list them in one variant.

So `variant` + `visit` does not replace every visitor; it replaces the ones whose type list you own [S005][S006].

▶ Check: L08-Q6

## Worked examples

### Example 1: a shape factory registry
```cpp
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <string>

struct Shape {
    virtual ~Shape() = default;
    virtual int corners() const = 0;
};
struct Triangle : Shape { int corners() const override { return 3; } };
struct Square : Shape { int corners() const override { return 4; } };
struct Circle : Shape { int corners() const override { return 0; } };

class ShapeFactory {
public:
    using Creator = std::function<std::unique_ptr<Shape>()>;
    void add(const std::string& key, Creator c) { creators_[key] = std::move(c); }
    std::unique_ptr<Shape> create(const std::string& key) const {
        auto it = creators_.find(key);
        if (it == creators_.end()) return nullptr;   // unknown key: caller must check
        return it->second();
    }
private:
    std::map<std::string, Creator> creators_;
};

int main() {
    ShapeFactory factory;
    // unique_ptr<Triangle> converts to unique_ptr<Shape>, so these lambdas fit Creator
    factory.add("triangle", [] { return std::make_unique<Triangle>(); });
    factory.add("square", [] { return std::make_unique<Square>(); });
    factory.add("circle", [] { return std::make_unique<Circle>(); });

    for (const std::string name : {"circle", "square", "star", "triangle"}) {
        if (auto shape = factory.create(name))
            std::cout << name << ": " << shape->corners() << " corners\n";
        else
            std::cout << name << ": unknown shape\n";
    }
}   // every Shape is freed by its unique_ptr; no delete anywhere
```
Output: `circle: 0 corners`, `square: 4 corners`, `star: unknown shape`, `triangle: 3 corners`. The caller never
names `Triangle`; it only knows `Shape` and a string [S004][S005]. Ownership is in the return type [S013].

### Example 2: a fluent builder and the designated-initializer alternative
```cpp
#include <iostream>
#include <stdexcept>
#include <string>

struct Report {
    std::string title;
    int pages = 1;
    bool landscape = false;
    std::string footer = "-";
};

class ReportBuilder {
public:
    ReportBuilder& title(std::string t) { r_.title = std::move(t); return *this; }
    ReportBuilder& pages(int n) { r_.pages = n; return *this; }
    ReportBuilder& landscape() { r_.landscape = true; return *this; }
    ReportBuilder& footer(std::string f) { r_.footer = std::move(f); return *this; }
    Report build() const {
        if (r_.title.empty() || r_.pages < 1) throw std::invalid_argument("bad report");
        return r_;   // validation is what the builder adds
    }
private:
    Report r_;
};

void print(const Report& r) {
    std::cout << r.title << " | " << r.pages << " pages | "
              << (r.landscape ? "landscape" : "portrait") << " | " << r.footer << '\n';
}

int main() {
    Report a = ReportBuilder{}.title("Sales Q3").pages(12).landscape().footer("internal").build();
    print(a);

    // C++20 designated initializers: same data, no builder class; skipped members keep defaults
    Report b{.title = "Sales Q3", .pages = 12, .footer = "internal"};
    print(b);
}
```
Output: `Sales Q3 | 12 pages | landscape | internal` then `Sales Q3 | 12 pages | portrait | internal`. The
aggregate needs no code but cannot validate; the builder can [S006][S005]. Designators must follow declaration
order (`.footer` before `.pages` would not compile) [S033].

### Example 3: what is wrong with this singleton?
A fragment (not meant to run):
```cpp
class Settings {
public:
    static Settings* get() {
        if (!instance_) instance_ = new Settings;   // lazy creation
        return instance_;
    }
    static void reset() { delete instance_; }        // BUG: instance_ is not set to nullptr
    int volume = 5;
private:
    Settings() = default;
    static Settings* instance_;
};
```
Problems, in order of severity: after `reset()`, the next `get()` sees a non-null pointer and returns the deleted
object — a dangling pointer [S004]; two threads calling `get()` first can both create an instance [S004]; and every
function that calls `Settings::get()` has a dependency invisible in its signature, so a test cannot substitute a
fake [S013]. The I.3 fix is to pass the dependency in [S013]:
```cpp
#include <iostream>
#include <string>
#include <vector>

class Logger {
public:
    void log(const std::string& m) { lines_.push_back(m); }
    const std::vector<std::string>& lines() const { return lines_; }
private:
    std::vector<std::string> lines_;
};

class OrderService {
public:
    explicit OrderService(Logger& log) : log_(&log) {}   // dependency visible in the constructor
    void place(int id) { log_->log("order " + std::to_string(id) + " placed"); }
private:
    Logger* log_;   // non-owning (R.3); the caller owns the Logger
};

int main() {
    Logger test_log;                 // a test can pass its own logger and inspect it
    OrderService service(test_log);
    service.place(7);
    service.place(8);
    for (const auto& line : test_log.lines()) std::cout << line << '\n';
}
```
Output: `order 7 placed`, `order 8 placed`. If a single shared instance is still wanted, create one `Logger` in
`main` and pass it everywhere: one instance by decision, not by global access [S013].

### Example 4: a pricing strategy swapped at run time
```cpp
#include <functional>
#include <iostream>

class Checkout {
public:
    using Pricing = std::function<int(int)>;   // cents in, cents out
    explicit Checkout(Pricing p) : pricing_(std::move(p)) {}
    void set_pricing(Pricing p) { pricing_ = std::move(p); }
    int total(int cents) const { return pricing_(cents); }
private:
    Pricing pricing_;
};

int regular(int cents) { return cents; }

template <class Pricing>               // compile-time strategy: fixed per type
struct StaticCart {
    int total(int cents) const { return Pricing{}(cents); }
};
struct HalfPrice { int operator()(int cents) const { return cents / 2; } };

int main() {
    Checkout c(regular);                                     // free function
    std::cout << "regular: " << c.total(2000) << '\n';

    c.set_pricing([](int cents) { return cents * 90 / 100; });   // lambda
    std::cout << "sale: " << c.total(2000) << '\n';

    const int coupon = 500;                                  // capturing lambda carries data
    c.set_pricing([coupon](int cents) { return cents > coupon ? cents - coupon : 0; });
    std::cout << "coupon: " << c.total(2000) << '\n';

    StaticCart<HalfPrice> cart;
    std::cout << "static half price: " << cart.total(2000) << '\n';
}
```
Output: `regular: 2000`, `sale: 1800`, `coupon: 1500`, `static half price: 1000`. No `Strategy` base class, no
raw pointer: the `std::function` owns a copy of whatever callable it is given [S011][S005].

### Example 5: editor commands with an undo stack
```cpp
#include <functional>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct Command { std::function<void()> run, undo; };

class Editor {
public:
    std::string text;
    void execute(Command c) { c.run(); history_.push_back(std::move(c)); show("do  "); }
    void undo() {
        if (history_.empty()) return;
        history_.back().undo();
        history_.pop_back();
        show("undo");
    }
private:
    void show(const char* tag) const { std::cout << tag << " [" << text << "]\n"; }
    std::vector<Command> history_;
};

Command prepend(Editor& e, std::string s) {
    const auto n = s.size();                         // what undo needs, captured now
    return { [&e, s] { e.text.insert(0, s); },
             [&e, n] { e.text.erase(0, n); } };
}

Command clear(Editor& e) {
    auto saved = std::make_shared<std::string>();    // shared by run and undo
    return { [&e, saved] { *saved = e.text; e.text.clear(); },
             [&e, saved] { e.text = *saved; } };
}

int main() {
    Editor ed;
    ed.execute(prepend(ed, "world"));
    ed.execute(prepend(ed, "hello "));
    ed.execute(clear(ed));
    ed.undo();
    ed.undo();
}
```
Output: `do   [world]`, `do   [hello world]`, `do   []`, `undo [hello world]`, `undo [world]`. `clear` must copy
the old text in `run`, because only `run` knows what is about to be lost [S005].

### Example 6: observer with RAII subscription tokens
```cpp
#include <functional>
#include <iostream>
#include <map>
#include <string>
#include <utility>

class Subject {
public:
    using Handler = std::function<void(const std::string&)>;

    class Subscription {                       // move-only RAII token
    public:
        Subscription(Subject* s, int id) : subject_(s), id_(id) {}
        Subscription(Subscription&& o) noexcept
            : subject_(std::exchange(o.subject_, nullptr)), id_(o.id_) {}
        Subscription& operator=(Subscription&&) = delete;
        Subscription(const Subscription&) = delete;
        Subscription& operator=(const Subscription&) = delete;
        ~Subscription() { if (subject_) subject_->remove(id_); }
    private:
        Subject* subject_;
        int id_;
    };

    [[nodiscard]] Subscription subscribe(Handler h) {
        const int id = next_id_++;
        handlers_.emplace(id, std::move(h));
        return Subscription(this, id);
    }
    void notify(const std::string& event) const {
        for (const auto& entry : handlers_) entry.second(event);
    }
private:
    void remove(int id) { handlers_.erase(id); }
    std::map<int, Handler> handlers_;
    int next_id_ = 1;
};

int main() {
    Subject clock;                             // created first, destroyed last
    auto logger = clock.subscribe([](const std::string& e) { std::cout << "logger: " << e << '\n'; });
    {
        auto display = clock.subscribe([](const std::string& e) { std::cout << "display: " << e << '\n'; });
        clock.notify("tick 1");
    }                                          // display's token unsubscribes here
    clock.notify("tick 2");
}
```
Output: `logger: tick 1`, `display: tick 1`, `logger: tick 2`. `[[nodiscard]]` matters: a discarded token would be
destroyed at once and unsubscribe immediately [S005].

### Example 7: a traffic light as a `variant` state machine
```cpp
#include <iostream>
#include <string>
#include <variant>

template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };
template <class... Ts> overloaded(Ts...) -> overloaded<Ts...>;

struct Red {};
struct Green {};
struct Yellow {};
using Light = std::variant<Red, Green, Yellow>;

Light next(const Light& l) {
    return std::visit(overloaded{
        [](const Red&) -> Light { return Green{}; },
        [](const Green&) -> Light { return Yellow{}; },
        [](const Yellow&) -> Light { return Red{}; }}, l);
}

std::string name(const Light& l) {
    return std::visit(overloaded{
        [](const Red&) { return std::string("red"); },
        [](const Green&) { return std::string("green"); },
        [](const Yellow&) { return std::string("yellow"); }}, l);
}

int main() {
    Light light = Red{};
    for (int i = 0; i < 4; ++i) {
        std::cout << name(light) << '\n';
        light = next(light);
    }
}
```
Output: `red`, `green`, `yellow`, `red`. Delete the `Yellow` lambda in `next` and the program no longer compiles:
`visit` demands that every alternative is handled [S011]. The GoF version would need a `LightState` base, three
subclasses and heap allocation per transition [S004][S005].

## Common misconceptions
- **"Singletons are fine because a function-local static is thread-safe."** Thread-safe creation solves one
  implementation bug; I.3's objections — hidden dependencies, global mutable state, untestable code — remain [S013].
- **"Strategy needs an interface hierarchy."** A `std::function` member or a template parameter is enough; any
  callable with the right signature, including a capturing lambda, is a strategy [S005][S011].
- **"An observer list can store raw pointers safely because raw pointers are non-owning."** Non-owning also means
  not lifetime-tracking: a destroyed observer leaves a dangling pointer. Tie unsubscription to a destructor [S013][S005].
- **"`variant` + `visit` replaces every visitor."** Only for a closed set of types you control; an open hierarchy
  extended by other modules still needs class-based double dispatch [S005][S006][S011].
- **"A factory should return `Base*` so callers can choose their smart pointer."** A `unique_ptr` already converts
  to `shared_ptr`; a raw pointer makes ownership invisible and leaks on the first forgotten `delete` [S013].

## Summary
- Factories return `std::unique_ptr<Base>`; a registry of `std::function` creators adds products without a `switch` [S013][S005].
- Fluent builders validate and assemble; for plain option bundles, C++20 designated initializers need no code [S006][S005].
- Avoid singletons (I.3): pass dependencies in; a raw-pointer singleton with manual reset dangles [S013][S004].
- Strategy and command become `std::function` values (or template parameters); each command captures what its undo needs [S005][S011].
- Observer uses RAII subscription tokens; State and Visitor use `variant` + `visit` for closed type sets, classes for open ones [S005][S006][S011].

## Check questions

### L08-Q1
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: Core Guideline I.3 advises avoiding singletons. Which reason matches the guideline?
- options: A) A singleton is slower than a free function because every call goes through a virtual function B) A singleton can never be created lazily C) A singleton is a global object in disguise: it hides dependencies and shared mutable state and makes code hard to test D) A singleton always leaks its instance at program exit
- answer: C
- grading: 1 = C [S013]. A and D are not general properties (a function-local static needs no virtual call and is destroyed at exit); B is false — lazy creation is the classic form [S004]. 0 = any other option.

### L08-Q2
- subtopic: ST14
- type: explain
- difficulty: 2
- question: A colleague's factory is declared `Shape* make_shape(const std::string& name);` and returns `new Circle` etc. Explain why `std::unique_ptr<Shape> make_shape(const std::string& name);` is the better signature, naming at least two concrete benefits, and say how an unknown name should be reported in both versions.
- answer: With `Shape*` the signature does not say who owns the object; raw pointers are meant to be non-owning and must not transfer ownership (R.3, I.11), so callers may forget `delete`, delete twice, or leak when an exception is thrown before the `delete` [S013]. `unique_ptr<Shape>` encodes ownership in the type (R.20): the object is freed on every path including exceptions, it cannot be copied by accident, and the caller can still convert it to `shared_ptr` if it needs shared ownership [S013]. The polymorphic delete works because `Shape` has a virtual destructor. In both versions an unknown name can return a null pointer (`nullptr` / empty `unique_ptr`), which the caller checks [S005].
- grading: 1 = ownership-in-the-type argument + at least one further concrete benefit (exception safety / no manual delete / converts to shared_ptr) + nullptr for unknown names; 0.5 = only "no memory leak" without the ownership/signature argument; 0 = prefers the raw pointer or no reason.

### L08-Q3
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: cpp
- question: The registry below already creates triangles and squares. Add a `Hexagon` shape (6 corners) and register it under the name `"hexagon"` so that the program prints the three lines shown. Do not change `main`'s loop or the `Registry` class.
- starter:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <map>
  #include <memory>
  #include <string>

  struct Shape {
      virtual ~Shape() = default;
      virtual int corners() const = 0;
  };
  struct Triangle : Shape { int corners() const override { return 3; } };
  struct Square : Shape { int corners() const override { return 4; } };
  // TODO: struct Hexagon

  class Registry {
  public:
      using Creator = std::function<std::unique_ptr<Shape>()>;
      void add(const std::string& key, Creator c) { creators_[key] = std::move(c); }
      const std::map<std::string, Creator>& all() const { return creators_; }
  private:
      std::map<std::string, Creator> creators_;
  };

  int main() {
      Registry reg;
      reg.add("triangle", [] { return std::make_unique<Triangle>(); });
      reg.add("square", [] { return std::make_unique<Square>(); });
      // TODO: register "hexagon"
      for (const auto& [name, create] : reg.all())
          std::cout << name << ": " << create()->corners() << '\n';
  }
  ```
- expected:
  ```
  hexagon: 6
  square: 4
  triangle: 3
  ```
- solution:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <map>
  #include <memory>
  #include <string>

  struct Shape {
      virtual ~Shape() = default;
      virtual int corners() const = 0;
  };
  struct Triangle : Shape { int corners() const override { return 3; } };
  struct Square : Shape { int corners() const override { return 4; } };
  struct Hexagon : Shape { int corners() const override { return 6; } };

  class Registry {
  public:
      using Creator = std::function<std::unique_ptr<Shape>()>;
      void add(const std::string& key, Creator c) { creators_[key] = std::move(c); }
      const std::map<std::string, Creator>& all() const { return creators_; }
  private:
      std::map<std::string, Creator> creators_;
  };

  int main() {
      Registry reg;
      reg.add("triangle", [] { return std::make_unique<Triangle>(); });
      reg.add("square", [] { return std::make_unique<Square>(); });
      reg.add("hexagon", [] { return std::make_unique<Hexagon>(); });
      for (const auto& [name, create] : reg.all())
          std::cout << name << ": " << create()->corners() << '\n';
  }
  ```
- answer: Derive `Hexagon` from `Shape` overriding `corners()` to return 6, and register a lambda returning `std::make_unique<Hexagon>()`. `std::function<std::unique_ptr<Shape>()>` accepts it because `unique_ptr<Hexagon>` converts to `unique_ptr<Shape>` [S011][S013]. The map is ordered by key, so "hexagon" prints first; no existing code had to change, which is the point of a registry [S005].
- grading: 1 = output matches, new class + one `add` call, no edits to Registry/loop, no raw `new`; 0.5 = output matches but via a raw `new` or by editing the loop; 0 = does not compile or wrong output.

### L08-Q4
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: A pricing strategy stored in a member of type `std::function<int(int)>` can be a lambda that captures a local variable by value, such as `[coupon](int cents) { return cents - coupon; }`.
- answer: True
- grading: 1 = True: `std::function` stores any copyable callable with a compatible signature, including capturing lambdas, which carry their own data; no `Strategy` base class is needed [S011][S005]. 0 = False.

### L08-Q5
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: cpp
- question: `make_append` returns a command whose `run` appends a string to the document. Implement its `undo` so that undoing removes exactly the characters this command appended. The program must print the six lines shown.
- starter:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <string>
  #include <vector>

  struct Document { std::string text; };
  struct Command { std::function<void()> run, undo; };

  Command make_append(Document& doc, std::string s) {
      const auto n = s.size();
      return {
          [&doc, s] { doc.text += s; },
          [&doc, n] { /* TODO: remove the n characters appended by run */ (void)n; }
      };
  }

  int main() {
      Document doc;
      std::vector<Command> history;
      auto exec = [&](Command c) {
          c.run();
          history.push_back(std::move(c));
          std::cout << "[" << doc.text << "]\n";
      };
      exec(make_append(doc, "Hello"));
      exec(make_append(doc, ", world"));
      exec(make_append(doc, "!"));
      while (!history.empty()) {
          history.back().undo();
          history.pop_back();
          std::cout << "undo -> [" << doc.text << "]\n";
      }
  }
  ```
- expected:
  ```
  [Hello]
  [Hello, world]
  [Hello, world!]
  undo -> [Hello, world]
  undo -> [Hello]
  undo -> []
  ```
- solution:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <string>
  #include <vector>

  struct Document { std::string text; };
  struct Command { std::function<void()> run, undo; };

  Command make_append(Document& doc, std::string s) {
      const auto n = s.size();
      return {
          [&doc, s] { doc.text += s; },
          [&doc, n] { doc.text.erase(doc.text.size() - n); }
      };
  }

  int main() {
      Document doc;
      std::vector<Command> history;
      auto exec = [&](Command c) {
          c.run();
          history.push_back(std::move(c));
          std::cout << "[" << doc.text << "]\n";
      };
      exec(make_append(doc, "Hello"));
      exec(make_append(doc, ", world"));
      exec(make_append(doc, "!"));
      while (!history.empty()) {
          history.back().undo();
          history.pop_back();
          std::cout << "undo -> [" << doc.text << "]\n";
      }
  }
  ```
- answer: `undo` erases the last `n` characters: `doc.text.erase(doc.text.size() - n);` (or `doc.text.resize(doc.text.size() - n);`). It works because the stack undoes commands in LIFO order, so the text this command appended is always at the end when its undo runs, and `run` captured the length `undo` needs [S005][S011].
- grading: 1 = output matches, undo uses the captured length (erase/resize); 0.5 = output matches but undo searches for the string with `rfind` or hard-codes lengths; 0 = wrong output or does not compile.

### L08-Q6
- subtopic: ST16
- type: exercise
- difficulty: 3
- language: cpp
- question: The media player below is a `std::variant` state machine with `Stopped` and `Playing`. Add a `Paused` state that remembers the track: `"pause"` while playing goes to `Paused` with the same track; in `Paused`, `"play"` resumes the same track, `"stop"` stops, and any other event leaves it paused. `describe` must print `paused <track>`. Use `std::visit`; do not add flags. The program must print the seven lines shown.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <variant>
  #include <vector>

  template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };
  template <class... Ts> overloaded(Ts...) -> overloaded<Ts...>;

  struct Stopped {};
  struct Playing { int track; };
  // TODO: struct Paused, and add it to the variant
  using Player = std::variant<Stopped, Playing>;

  Player on_event(const Player& p, const std::string& ev) {
      return std::visit(overloaded{
          [&](const Stopped&) -> Player {
              if (ev == "play") return Playing{1};
              return p;
          },
          [&](const Playing& s) -> Player {
              if (ev == "stop") return Stopped{};
              if (ev == "next") return Playing{s.track + 1};
              // TODO: "pause"
              return p;
          }
          // TODO: Paused
      }, p);
  }

  std::string describe(const Player& p) {
      return std::visit(overloaded{
          [](const Stopped&) { return std::string("stopped"); },
          [](const Playing& s) { return "playing " + std::to_string(s.track); }
          // TODO: Paused
      }, p);
  }

  int main() {
      Player p = Stopped{};
      const std::vector<std::string> events{"play", "next", "pause", "next", "play", "pause", "stop"};
      for (const auto& ev : events) {
          p = on_event(p, ev);
          std::cout << ev << " -> " << describe(p) << '\n';
      }
  }
  ```
- expected:
  ```
  play -> playing 1
  next -> playing 2
  pause -> paused 2
  next -> paused 2
  play -> playing 2
  pause -> paused 2
  stop -> stopped
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <variant>
  #include <vector>

  template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };
  template <class... Ts> overloaded(Ts...) -> overloaded<Ts...>;

  struct Stopped {};
  struct Playing { int track; };
  struct Paused { int track; };
  using Player = std::variant<Stopped, Playing, Paused>;

  Player on_event(const Player& p, const std::string& ev) {
      return std::visit(overloaded{
          [&](const Stopped&) -> Player {
              if (ev == "play") return Playing{1};
              return p;
          },
          [&](const Playing& s) -> Player {
              if (ev == "stop") return Stopped{};
              if (ev == "next") return Playing{s.track + 1};
              if (ev == "pause") return Paused{s.track};
              return p;
          },
          [&](const Paused& s) -> Player {
              if (ev == "play") return Playing{s.track};
              if (ev == "stop") return Stopped{};
              return p;
          }
      }, p);
  }

  std::string describe(const Player& p) {
      return std::visit(overloaded{
          [](const Stopped&) { return std::string("stopped"); },
          [](const Playing& s) { return "playing " + std::to_string(s.track); },
          [](const Paused& s) { return "paused " + std::to_string(s.track); }
      }, p);
  }

  int main() {
      Player p = Stopped{};
      const std::vector<std::string> events{"play", "next", "pause", "next", "play", "pause", "stop"};
      for (const auto& ev : events) {
          p = on_event(p, ev);
          std::cout << ev << " -> " << describe(p) << '\n';
      }
  }
  ```
- answer: Add `struct Paused { int track; };` to the variant, a `"pause"` branch in the `Playing` lambda returning `Paused{s.track}`, and a `Paused` lambda in both visitors. Adding the alternative without the lambdas fails to compile, because `visit` requires every alternative to be handled — the compiler lists every place the new state must be covered [S011][S005]. The track lives in the state struct, so no flag is needed.
- grading: 1 = output matches, Paused is a variant alternative carrying the track, both visitors extended; 0.5 = output matches but state encoded with an extra bool/flag or a generic catch-all lambda that hides missing cases; 0 = wrong output or does not compile.

### L08-Q7
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: What is wrong with this code?
  ```cpp
  struct Listener { void on_click() { /* ... */ } };
  class Button {
      std::vector<Listener*> listeners_;
  public:
      void add(Listener* l) { listeners_.push_back(l); }
      void click() { for (auto* l : listeners_) l->on_click(); }
  };
  void setup(Button& b) { Listener local; b.add(&local); }
  // later: setup(button); button.click();
  ```
- options: A) Nothing: raw pointers are non-owning (R.3), so storing them is always safe B) After `setup` returns, `local` is destroyed but the button keeps its address, so `click()` calls through a dangling pointer (undefined behaviour); unsubscribing in a destructor, e.g. via an RAII subscription token, fixes it C) It leaks memory because nobody deletes `local` D) It does not compile because the address of a local variable cannot be stored in a vector
- answer: B
- grading: 1 = B: non-owning raw pointers do not track lifetime, so the observer list dangles once `local` dies; tie unsubscription to the observer's lifetime with an RAII token (or use weak_ptr) [S013][S005]. A is the "non-owning means safe" misconception; C is wrong (automatic storage, nothing to delete); D is wrong (it compiles). 0 = any other option.
