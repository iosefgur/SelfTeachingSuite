---
id: L02
title: "Special members at depth and exception safety"
subtopics: [ST03, ST12]
minutes: 45
prerequisites: [L01]
---
# Special members at depth and exception safety

> Toolchain: C++20 (Study App Run: MSVC `/std:c++20 /W4 /EHsc /permissive-`; GCC/Clang `-std=c++20` work too) · sources [S005, S006, S007, S013, S015]

You already know RAII and the names "rule of three/five" from `cpp-for-c-programmers`. This lesson covers the
parts that bite experienced programmers: one innocent-looking destructor that silently turns every move into a copy,
the swap idiom, and what "exception safe" precisely means. Coming from C: there, cleanup is a `goto fail` chain you
write by hand; in C++ the compiler writes it — *if* each resource has an owner whose destructor runs.

## Objectives
By the end you can:
1. **Predict** which special members the compiler declares when you declare a destructor or a copy operation.
2. **Apply** the rule of zero first and the rule of five when a class must own a resource directly, using `=default` / `=delete`.
3. **Implement** `swap` and copy-and-swap assignment, and **explain** their cost.
4. **Classify** operations by the no-throw / strong / basic guarantee and **make** an update strongly exception safe.

## Theory

### 1. What the compiler writes for you — and when it stops (≈ 5 min)
The six special members are the default constructor, destructor, copy constructor, copy assignment, move
constructor and move assignment. Their implicit generation is linked [S007]:
- If you **declare a copy operation or a destructor**, the compiler does **not** declare the implicit **move**
  constructor and move assignment [S007]. Copying is still generated, so code that says `std::move(x)` compiles and
  quietly **copies** — the xvalue binds to `const T&` (L01).
- If you declare a move operation, the implicit copy operations are defined as deleted [S007].

So a destructor added "just to log something" turns every move of the class into a copy (worked example 1). The
compiler gives no error; only performance (or a copy counter) tells you.

▶ Check: answer **L02-Q1** below.

### 2. Rule of zero first, rule of five when you must (≈ 5 min)
**Rule of zero (C.20):** "If you can avoid defining any default operations, do." [S013] Let members that already
manage themselves — `std::vector`, `std::string`, `std::unique_ptr` — own the resources; then all six generated
members are correct, including `noexcept` moves [S007][S013].

**Rule of five (C.21):** if you define or `=delete` *any* of copy constructor, copy assignment, move constructor,
move assignment or destructor, define or `=delete` **all** of them [S013]. Writing them consistently (C.22) avoids
the silent move suppression above [S013].
- `= default` says "the compiler's version is what I want" and keeps the members visible to the reader (C.80) [S013].
- `= delete` forbids an operation; unlike a private, never-defined member (the C++98 trick) a deleted function gives
  a clear compile error at the call site, also inside the class and its friends.

Typical cases for writing the five: a class that directly owns a raw handle (a C `FILE*`, an OS handle), or a
class that must log/count its lifetime. Even then, prefer wrapping the raw handle in its own small RAII class so
the outer class goes back to the rule of zero [S013][S015].

▶ Check: answer **L02-Q2** below.

### 3. `swap` and copy-and-swap (≈ 5 min)
A resource-owning class should offer a cheap, **non-throwing `swap`** that just exchanges members [S006][S015].
Convention: a member `swap(T&) noexcept` plus a non-member `friend void swap(T&, T&) noexcept`. Generic code calls
it as `using std::swap; swap(a, b);` so that argument-dependent lookup finds your overload and falls back to
`std::swap` for other types [S006].

**Copy-and-swap assignment** builds the new state first and then exchanges it in [S006][S015]:
```cpp
// fragment
Buffer& operator=(Buffer other) noexcept {  // by value: copy (from lvalue) or move (from rvalue) happens HERE
    swap(other);                            // cannot throw
    return *this;                           // old contents die with `other`
}
```
One function serves as both copy and move assignment, handles self-assignment automatically and gives the strong
guarantee (section 5) [S015]. **Cost:** a copy assignment always allocates a fresh buffer even when the existing
one is big enough, and a move assignment does an extra move; separate copy/move assignments can reuse storage.
For most classes clarity wins; for hot containers it may not.

▶ Check: answer **L02-Q3** below (code exercise).

### 4. Three exception-safety guarantees (≈ 5 min)
An operation can promise one of three levels [S015]:

| Guarantee | Promise if an exception escapes |
|---|---|
| **No-throw** (no-fail) | nothing escapes — the operation always succeeds (`noexcept`) |
| **Strong** (commit-or-rollback) | the program state is unchanged, nothing leaks |
| **Basic** | invariants still hold and nothing leaks, but the state may have changed |

Wikipedia adds a fourth level, **no guarantee** (anything can happen); the hierarchy is the same [S015].
Both strong and basic assume **destructors do not throw**; the standard library requires that of your types [S015].

Two construction facts follow [S015]:
- **A constructor that throws does not run its own destructor.** Members and bases that were *already constructed*
  are destroyed, but a class that holds two owning raw pointers leaks the first allocation when the second one throws.
  Fix: one resource per owner — `std::unique_ptr` members (worked example 4) [S015][S013].
- Cleanup belongs in destructors (RAII, E.6), **not in catch blocks** [S013][S015].

▶ Check: answer **L02-Q4** below.

### 5. Getting the strong guarantee; `noexcept`; where to catch (≈ 5 min)
Recipe for the strong guarantee: **do all the work that can throw on the side (a copy), then commit with operations
that cannot throw** — a `noexcept` swap or move [S015][S006]. Worked example 3 contrasts a basic-only "update in
place" with "build aside, then swap".

`noexcept` matters twice:
- Moves and `swap` should be `noexcept`: containers move during growth only if moving cannot throw (L01), and the
  commit step of the strong guarantee needs a non-throwing operation [S015][S007]. E.12: use `noexcept` when
  throwing is impossible or unacceptable [S013].
- `noexcept` is a promise, not a check: if an exception tries to leave a `noexcept` function, `std::terminate` is
  called [S015][S013].

```cpp
// fragment
void commit() noexcept { items.push_back(make_item()); }  // push_back may throw bad_alloc -> std::terminate
```

**Where to catch:** only where you can do something useful — recover completely, or add context and rethrow; at the
top level, terminating can be the honest choice. `catch (...) {}` everywhere hides broken invariants [S015].
E.19 (`final_action`, cleanup without a dedicated handle class) returns in L09 [S013].

▶ Check: answer **L02-Q5** and **L02-Q6** below.

## Worked examples

### Example 1 — the innocent destructor
`Payload` reports how it is copied or moved. `Log` adds an empty destructor; `LogFixed` declares all five with
`= default` (C.21, C.80) [S013][S007].
```cpp
#include <iostream>
#include <utility>

struct Payload {
    Payload() = default;
    Payload(const Payload&) { std::cout << "  Payload copied\n"; }
    Payload(Payload&&) noexcept { std::cout << "  Payload moved\n"; }
    Payload& operator=(const Payload&) = default;
    Payload& operator=(Payload&&) = default;
    ~Payload() = default;
};

struct Log {                 // "just added a destructor"
    Payload data;
    ~Log() {}                // user-declared destructor: implicit move operations are not declared
};

struct LogFixed {
    Payload data;
    LogFixed() = default;
    LogFixed(const LogFixed&) = default;
    LogFixed(LogFixed&&) = default;
    LogFixed& operator=(const LogFixed&) = default;
    LogFixed& operator=(LogFixed&&) = default;
    ~LogFixed() {}
};

int main() {
    std::cout << "Log b = std::move(a):\n";
    Log a;
    Log b = std::move(a);            // falls back to the copy constructor
    std::cout << "LogFixed d = std::move(c):\n";
    LogFixed c;
    LogFixed d = std::move(c);       // the defaulted move constructor moves the member
}
```
Output:
```text
Log b = std::move(a):
  Payload copied
LogFixed d = std::move(c):
  Payload moved
```
Even better: delete `~Log()` altogether and you are back at the rule of zero.

### Example 2 — rule of five with copy-and-swap
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <memory>
#include <utility>

class Buffer {
    std::size_t size_ = 0;
    std::unique_ptr<int[]> data_;
public:
    explicit Buffer(std::size_t n) : size_(n), data_(std::make_unique<int[]>(n)) {
        for (std::size_t i = 0; i < n; ++i) data_[i] = static_cast<int>(i + 1);
    }
    Buffer(const Buffer& o) : size_(o.size_), data_(std::make_unique<int[]>(o.size_)) {
        std::copy(o.data_.get(), o.data_.get() + o.size_, data_.get());
    }
    Buffer(Buffer&& o) noexcept
        : size_(std::exchange(o.size_, 0)), data_(std::move(o.data_)) {}
    Buffer& operator=(Buffer other) noexcept {   // copy- and move-assignment in one
        swap(other);
        return *this;
    }
    ~Buffer() = default;                         // unique_ptr frees the array

    void swap(Buffer& o) noexcept {
        using std::swap;
        swap(size_, o.size_);
        swap(data_, o.data_);
    }
    friend void swap(Buffer& a, Buffer& b) noexcept { a.swap(b); }

    int& operator[](std::size_t i) { return data_[i]; }
    void print(const char* name) const {
        std::cout << name << " (" << size_ << "):";
        for (std::size_t i = 0; i < size_; ++i) std::cout << ' ' << data_[i];
        std::cout << '\n';
    }
};

int main() {
    Buffer a(3);
    Buffer b = a;              // copy constructor: independent copy
    b[0] = 100;
    Buffer c(1);
    c = std::move(b);          // move-assign: parameter move-constructed, then swapped
    Buffer& alias = c;
    c = alias;                 // self-assignment is safe: we swap with a copy
    a.print("a");
    c.print("c");
}
```
Output:
```text
a (3): 1 2 3
c (3): 100 2 3
```
`b` is not printed: after the move its contents are whatever our design left there; a reader should not depend on it.

### Example 3 — basic vs strong guarantee
`Item`'s copy constructor fails on a chosen copy (a deterministic stand-in for `bad_alloc`).
```cpp
#include <iostream>
#include <stdexcept>
#include <utility>
#include <vector>

struct Item {
    static inline int copies_left = -1;           // -1: never fail
    int value;
    explicit Item(int v) : value(v) {}
    Item(const Item& o) : value(o.value) {
        if (copies_left == 0) throw std::runtime_error("copy failed");
        if (copies_left > 0) --copies_left;
    }
    Item(Item&&) noexcept = default;
    Item& operator=(const Item&) = default;
    Item& operator=(Item&&) noexcept = default;
    ~Item() = default;
};

struct Config {
    std::vector<Item> first, second;

    void update_in_place(const std::vector<Item>& f, const std::vector<Item>& s) {   // basic
        first.clear();
        for (const Item& it : f) first.push_back(it);
        second.clear();
        for (const Item& it : s) second.push_back(it);
    }
    void update_strong(const std::vector<Item>& f, const std::vector<Item>& s) {     // strong
        std::vector<Item> new_first(f);           // may throw: nothing touched yet
        std::vector<Item> new_second(s);          // may throw: nothing touched yet
        first.swap(new_first);                    // commit: no-throw
        second.swap(new_second);
    }
};

template <class Update>
void attempt(const char* label, Update update) {
    Config cfg{{Item(1), Item(2)}, {Item(3), Item(4)}};
    const std::vector<Item> f{Item(10), Item(20), Item(30)}, s{Item(40), Item(50), Item(60)};
    Item::copies_left = 4;                        // 4 copies succeed, the 5th throws
    try { update(cfg, f, s); } catch (const std::exception& e) { std::cout << e.what() << " -> "; }
    Item::copies_left = -1;
    std::cout << label << ": first=" << cfg.first.size() << " second=" << cfg.second.size() << '\n';
}

int main() {
    attempt("in place", [](Config& c, const auto& f, const auto& s) { c.update_in_place(f, s); });
    attempt("strong  ", [](Config& c, const auto& f, const auto& s) { c.update_strong(f, s); });
}
```
Output:
```text
copy failed -> in place: first=3 second=1
copy failed -> strong  : first=2 second=2
```
Both versions are leak-free and leave valid vectors (basic guarantee), but only the second leaves the old state
untouched (strong) [S015].

### Example 4 — the leaky constructor
```cpp
#include <iostream>
#include <memory>
#include <stdexcept>

struct Part {
    static inline int live = 0;
    explicit Part(bool fail) { if (fail) throw std::runtime_error("part failed"); ++live; }
    Part(const Part&) = delete;
    Part& operator=(const Part&) = delete;
    ~Part() { --live; }
};

struct Leaky {                                     // two owning raw pointers
    Part* a;
    Part* b;
    Leaky() : a(new Part(false)), b(new Part(true)) {}
    Leaky(const Leaky&) = delete;
    Leaky& operator=(const Leaky&) = delete;
    ~Leaky() { delete b; delete a; }               // never runs: the constructor did not finish
};

struct Safe {                                      // one owner per resource, rule of zero
    std::unique_ptr<Part> a;
    std::unique_ptr<Part> b;
    Safe() : a(std::make_unique<Part>(false)), b(std::make_unique<Part>(true)) {}
};

int main() {
    try { Leaky x; } catch (const std::exception&) {}
    std::cout << "after Leaky: live=" << Part::live << '\n';
    Part::live = 0;                                // forget the leaked Part for the next test
    try { Safe y; } catch (const std::exception&) {}
    std::cout << "after Safe: live=" << Part::live << '\n';
}
```
Output:
```text
after Leaky: live=1
after Safe: live=0
```
In `Safe`, member `a` was fully constructed before `b` threw, so its destructor runs during unwinding [S015].

## Common misconceptions
- **"Always write the rule of five."** Rule of zero first (C.20); write the five only for a class that directly owns a resource [S013].
- **"Adding a destructor is harmless."** It suppresses the implicit moves; `std::move` then copies silently [S007].
- **"Release resources in catch blocks."** Use destructors (RAII); catch blocks are skipped on other paths and duplicate code [S015][S013].
- **"`catch (...)` everywhere makes code safe."** Swallowing exceptions hides broken invariants; catch where you can act [S015].
- **"A throwing move is fine — `vector` will cope."** It copes by *copying* every element when it grows [S007][S015].
- **"`noexcept` makes the compiler check that nothing throws."** Violations call `std::terminate` at run time [S015][S013].

## Summary
- Declaring a destructor or copy operation suppresses the implicit moves; declaring a move deletes the implicit copies [S007].
- Rule of zero by default (C.20); otherwise define or delete all five (C.21) and spell defaults with `=default` (C.80) [S013].
- Provide a `noexcept` member + friend `swap`; call it as `using std::swap; swap(a, b);`; copy-and-swap assignment is simple and strongly safe but may allocate more [S006][S015].
- Guarantees: no-throw ⊃ strong (commit-or-rollback) ⊃ basic (invariants, no leaks); destructors never throw [S015].
- A throwing constructor skips its own destructor — one owner per resource; build aside, commit with non-throwing swap/move; `noexcept` violated = `std::terminate` [S015][S013].

## Check questions

### L02-Q1
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: A class has only data members of type `std::vector<int>` and `std::string`, and you add a user-declared destructor `~Report() { }`. Which special members does the compiler still provide implicitly?
- options: A) All five: copy constructor, copy assignment, move constructor, move assignment (and of course the destructor you wrote) B) Copy constructor and copy assignment, but no move constructor or move assignment — moves fall back to copies C) Move constructor and move assignment only; copying becomes deleted D) None of them; a user-declared destructor disables all implicit copy and move operations
- answer: B
- hint: Which operations are suppressed by a user-declared destructor, and which ones are merely deprecated?
- grading: 1 = B: a user-declared destructor suppresses the implicit move operations, but copying is still generated, so `std::move(r)` compiles and copies [S007]. A is the "adding a destructor is harmless" misconception; C describes declaring a move operation the other way round; D overstates it. 0 = any other option.

### L02-Q2
- subtopic: ST03
- type: true-false
- difficulty: 1
- question: A class whose only user-declared special member is a copy constructor still gets an implicitly declared move constructor, so `T b = std::move(a);` moves.
- answer: False
- grading: 1 = False: declaring a copy operation (or a destructor) suppresses the implicit move constructor and move assignment; `std::move(a)` then binds to the copy constructor and copies [S007]. C.21: declare all five or none [S013]. 0 = True.

### L02-Q3
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: `IntBuf` owns a `std::unique_ptr<int[]>` and so far has only a copy constructor, so `main` does not compile (no assignment operators). Complete the rule of five: a `noexcept` move constructor that leaves the source with size 0, copy assignment, move assignment (separately or as one copy-and-swap `operator=`), and a destructor (`= default` is fine). Self-assignment must work. Do not change `main`.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <memory>
  #include <utility>

  class IntBuf {
      std::size_t size_ = 0;
      std::unique_ptr<int[]> data_;
  public:
      explicit IntBuf(std::size_t n) : size_(n), data_(std::make_unique<int[]>(n)) {
          for (std::size_t i = 0; i < n; ++i) data_[i] = static_cast<int>(10 * (i + 1));
      }
      IntBuf(const IntBuf& o) : size_(o.size_), data_(std::make_unique<int[]>(o.size_)) {
          std::copy(o.data_.get(), o.data_.get() + o.size_, data_.get());
      }
      // TODO: move constructor (noexcept, source ends with size 0),
      //       copy assignment, move assignment, destructor

      std::size_t size() const { return size_; }
      int& operator[](std::size_t i) { return data_[i]; }
      void print(const char* name) const {
          std::cout << name << ':';
          for (std::size_t i = 0; i < size_; ++i) std::cout << ' ' << data_[i];
          std::cout << '\n';
      }
  };

  int main() {
      IntBuf a(3);
      IntBuf b = a;
      b[0] = 7;
      IntBuf c = std::move(a);
      IntBuf d(1);
      d = b;
      IntBuf& alias = d;
      d = alias;
      IntBuf e(2);
      e = std::move(c);
      std::cout << "a.size=" << a.size() << '\n';
      b.print("b");
      d.print("d");
      e.print("e");
  }
  ```
- expected:
  ```
  a.size=0
  b: 7 20 30
  d: 7 20 30
  e: 10 20 30
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <memory>
  #include <utility>

  class IntBuf {
      std::size_t size_ = 0;
      std::unique_ptr<int[]> data_;
  public:
      explicit IntBuf(std::size_t n) : size_(n), data_(std::make_unique<int[]>(n)) {
          for (std::size_t i = 0; i < n; ++i) data_[i] = static_cast<int>(10 * (i + 1));
      }
      IntBuf(const IntBuf& o) : size_(o.size_), data_(std::make_unique<int[]>(o.size_)) {
          std::copy(o.data_.get(), o.data_.get() + o.size_, data_.get());
      }
      IntBuf(IntBuf&& o) noexcept
          : size_(std::exchange(o.size_, 0)), data_(std::move(o.data_)) {}
      IntBuf& operator=(IntBuf other) noexcept {   // copy-and-swap: copy and move assignment
          swap(other);
          return *this;
      }
      ~IntBuf() = default;

      void swap(IntBuf& o) noexcept {
          using std::swap;
          swap(size_, o.size_);
          swap(data_, o.data_);
      }
      friend void swap(IntBuf& x, IntBuf& y) noexcept { x.swap(y); }

      std::size_t size() const { return size_; }
      int& operator[](std::size_t i) { return data_[i]; }
      void print(const char* name) const {
          std::cout << name << ':';
          for (std::size_t i = 0; i < size_; ++i) std::cout << ' ' << data_[i];
          std::cout << '\n';
      }
  };

  int main() {
      IntBuf a(3);
      IntBuf b = a;
      b[0] = 7;
      IntBuf c = std::move(a);
      IntBuf d(1);
      d = b;
      IntBuf& alias = d;
      d = alias;
      IntBuf e(2);
      e = std::move(c);
      std::cout << "a.size=" << a.size() << '\n';
      b.print("b");
      d.print("d");
      e.print("e");
  }
  ```
- answer: Declaring the copy constructor suppressed the implicit moves, and the `unique_ptr` member makes the implicit copy assignment deleted, so all of them must be written (C.21) [S007][S013]. The move constructor transfers the pointer and uses `std::exchange(o.size_, 0)` so the source is empty, and is `noexcept` [S007]. Copy-and-swap `operator=(IntBuf other) noexcept` covers copy and move assignment and is self-assignment safe [S015][S006]; separate assignments are equally correct if copy assignment allocates before releasing (or checks `this != &o`).
- grading: 1 = output matches, all five present (destructor may be `= default`), move constructor `noexcept`, self-assignment safe by design; 0.5 = output matches but move constructor not `noexcept`, or copy assignment frees the old buffer before copying (works here only by luck) ; 0 = output differs or does not compile.

### L02-Q4
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: Three functions are described by what happens when they fail: (i) `Cache::reload()` — if it throws, the cache contains exactly the entries it had before; (ii) `Cache::swap(Cache&)` — never throws; (iii) `Cache::merge()` — if it throws, the cache is valid and nothing leaks, but some entries may already have been added. Which guarantees do (i), (ii), (iii) give?
- options: A) strong, no-throw, basic B) basic, no-throw, strong C) strong, basic, no-throw D) no-throw, strong, basic
- answer: A
- grading: 1 = A: unchanged state on failure = strong (commit-or-rollback); never throws = no-throw; valid but possibly changed, no leaks = basic [S015]. 0 = any other option.

### L02-Q5
- subtopic: ST12
- type: explain
- difficulty: 2
- question: Explain why copy-and-swap assignment, `T& operator=(T other) noexcept { swap(other); return *this; }`, gives the strong exception-safety guarantee. Which step may throw, what state is `*this` in at that moment, and what does the idiom cost compared with a hand-written copy assignment?
- answer: All work that can throw (allocating and copying) happens while constructing the by-value parameter `other`, *before* the function body runs; if it throws, `*this` has not been touched, so the old state survives (strong) [S015]. The commit is a `swap` of members that cannot throw, so once it starts it completes; the old contents are released by `other`'s destructor, which does not throw [S015][S006]. Costs: a copy assignment always builds a complete new copy (allocation) even when the existing storage could have been reused, needs temporary memory for both states at once, and move assignment pays an extra move plus swap; a hand-written copy assignment can reuse capacity but then typically offers only the basic guarantee.
- grading: 1 = throwing step located in the parameter copy + `*this` untouched + non-throwing swap commit + at least one cost (extra allocation / no storage reuse / peak memory); 0.5 = correct mechanism but no cost, or cost without a clear reason why `*this` is unchanged; 0 = claims swap does the copying or that the idiom prevents exceptions.

### L02-Q6
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: cpp
- question: `Inventory::replace_all` changes the label first and then copies items one by one; when a copy throws, the inventory is left half-updated. Rewrite only `replace_all` so it gives the **strong** guarantee: after the failure the old label and items must be intact. Do not change `Item` or `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <utility>
  #include <vector>

  struct Item {
      static inline int copies_left = 1000;    // copies allowed before one throws
      std::string name;
      explicit Item(std::string n) : name(std::move(n)) {}
      Item(const Item& o) : name(o.name) {
          if (copies_left == 0) throw std::runtime_error("copy failed");
          --copies_left;
      }
      Item(Item&&) noexcept = default;
      Item& operator=(const Item&) = default;
      Item& operator=(Item&&) noexcept = default;
      ~Item() = default;
  };

  class Inventory {
      std::string label_;
      std::vector<Item> items_;
  public:
      Inventory(std::string label, std::vector<Item> items)
          : label_(std::move(label)), items_(std::move(items)) {}

      void replace_all(std::string new_label, const std::vector<Item>& src) {
          label_ = std::move(new_label);       // changed before the risky part
          items_.clear();
          for (const Item& it : src) items_.push_back(it);   // a copy may throw
      }

      void print() const {
          std::cout << "label=" << label_ << " items=";
          for (const Item& it : items_) std::cout << it.name << ' ';
          std::cout << '\n';
      }
  };

  int main() {
      Inventory inv("v1", {Item("apple"), Item("pear")});
      const std::vector<Item> src{Item("x"), Item("y"), Item("z")};
      Item::copies_left = 2;                   // the third copy fails
      try {
          inv.replace_all("v2", src);
      } catch (const std::exception& e) {
          std::cout << "caught: " << e.what() << '\n';
      }
      inv.print();
  }
  ```
- expected:
  ```
  caught: copy failed
  label=v1 items=apple pear
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <utility>
  #include <vector>

  struct Item {
      static inline int copies_left = 1000;    // copies allowed before one throws
      std::string name;
      explicit Item(std::string n) : name(std::move(n)) {}
      Item(const Item& o) : name(o.name) {
          if (copies_left == 0) throw std::runtime_error("copy failed");
          --copies_left;
      }
      Item(Item&&) noexcept = default;
      Item& operator=(const Item&) = default;
      Item& operator=(Item&&) noexcept = default;
      ~Item() = default;
  };

  class Inventory {
      std::string label_;
      std::vector<Item> items_;
  public:
      Inventory(std::string label, std::vector<Item> items)
          : label_(std::move(label)), items_(std::move(items)) {}

      void replace_all(std::string new_label, const std::vector<Item>& src) {
          std::vector<Item> fresh(src);        // all throwing work on the side
          items_.swap(fresh);                  // commit: no-throw
          label_ = std::move(new_label);       // string move assignment: no-throw
      }

      void print() const {
          std::cout << "label=" << label_ << " items=";
          for (const Item& it : items_) std::cout << it.name << ' ';
          std::cout << '\n';
      }
  };

  int main() {
      Inventory inv("v1", {Item("apple"), Item("pear")});
      const std::vector<Item> src{Item("x"), Item("y"), Item("z")};
      Item::copies_left = 2;                   // the third copy fails
      try {
          inv.replace_all("v2", src);
      } catch (const std::exception& e) {
          std::cout << "caught: " << e.what() << '\n';
      }
      inv.print();
  }
  ```
- answer: Build the new item list aside (`std::vector<Item> fresh(src);` — this is where a copy may throw, while the inventory is untouched), then commit with operations that cannot throw: `items_.swap(fresh)` and the move assignment of the label [S015]. The old items are destroyed with `fresh` at the end of the function. The label must not be changed before the risky copy [S015].
- grading: 1 = output matches, all throwing work happens before any member changes, commit uses swap/move only; 0.5 = output matches but the commit step can still throw (e.g. `items_ = fresh;` copy assignment) or a try/catch restores the old values by hand; 0 = output differs or does not compile.
