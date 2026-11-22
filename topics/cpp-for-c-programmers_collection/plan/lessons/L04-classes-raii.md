---
id: L04
title: "Classes, constructors/destructors & RAII"
subtopics: [ST05]
minutes: 36
prerequisites: [L01, L02, L03]
---
## Objectives
By the end of this lesson you can:
1. **Write** a class with private data, a constructor with a member-initialiser list, `const` member functions and a destructor.
2. **Explain** RAII and **predict** construction/destruction order, including early returns and exceptions.
3. **Rewrite** C `goto cleanup` code as RAII.
4. **Apply** `explicit` to single-argument constructors and **explain** the implicit-conversion bug it prevents.

## Theory

### From struct + functions to a class
**The C habit.** A C "object" is a `struct` plus a family of functions that take a pointer to it, and a convention that callers use `init` first and `destroy` last:

```c
struct buffer { unsigned char *data; size_t size; };
int  buffer_init(struct buffer *b, size_t n);
void buffer_destroy(struct buffer *b);
/* nothing stops a caller from touching b->size directly, or forgetting destroy */
```

**The C++ idiom.** A class bundles the data with the functions that maintain its *invariants* (rules such as "`size` is the number of bytes `data` points to"). Access control enforces them: members after `private:` can only be touched by the class's own member functions, so a caller cannot break the invariant by writing `b.size = 99`. In a `class` members are private by default; in a `struct` they are public by default — otherwise the two keywords are the same [unsourced].

Member functions receive the object implicitly (`this`), so `buffer_size(&b)` becomes `b.size()`. A member function that doesn't change the object's observable state should be marked `const` (Con.2) — `std::size_t size() const;` — so it can be called on `const` objects and through `const&` parameters (L02) [S001].

The big shift is not syntax: the constructor replaces `init` and the destructor replaces `destroy`, and the compiler calls both for you. The rest of this lesson is about what that buys.

▶ Check: L04-Q1

### Constructors, initialiser lists, explicit
**The C habit.** Create the struct uninitialised, then call `init`, or `memset` it to zero.

**Constructors.** A constructor has the class's name and no return type, and it runs when the object is created. Initialise members in the *member-initialiser list* — `Buffer(std::size_t n) : data_(...), size_(n) {}` — which constructs each member directly with its value instead of assigning after the fact. If the constructor cannot establish the invariant it should throw, so a half-built object never escapes [S006].

**Don't `memset`/`memcpy` class objects.** C.90: don't rely on `memset` or `memcpy` to initialise or copy objects of class type [S001]. A class may contain members like `std::string` with their own invariants (internal pointers); overwriting them with zero bytes corrupts them. Initialise through constructors instead.

**`explicit`.** A constructor that can be called with one argument doubles as an *implicit conversion*. The Core Guidelines' example: with a non-`explicit` `String(int size)`, the line `String s = 10;` compiles and silently creates a 10-character string — and so does passing `10` to any function expecting a `String` [S001]. C.46 says: make single-argument constructors `explicit` by default [S001]. Then `String s{10};` (deliberate) still works, but `String s = 10;` and `f(10)` are compile errors.

▶ Check: L04-Q2

### Destructors and deterministic cleanup
**The C habit.** You call `buffer_destroy(&b)` yourself, on every path out of the function, and hope no one adds a `return` in between.

**Destructors.** A destructor (`~Buffer()`) runs automatically when the object's lifetime ends — for a local variable, when control leaves its scope by *any* route: falling off the end, `return`, `break`, or an exception passing through [S006]. You never call it by hand for a local object.

**Order.** Objects are destroyed in the *reverse* order of their construction [S006]. If `A` is created and then `B`, `B` is destroyed first — exactly the order a C programmer writes cleanup labels in (`close_b:` before `close_a:`). The same holds for members of a class and for bases: if a constructor throws part-way, the members and bases already constructed are destroyed in reverse order, so nothing leaks [S006].

**Destructors must not throw.** A destructor is where resources are released; it must not throw an exception [S006]. Microsoft's guidance makes the same point: never let exceptions escape destructors or deallocation functions [S005]. If releasing can fail (e.g. a final flush), report it another way — log it, or provide an explicit `close()` the caller can check — and let the destructor do best-effort cleanup.

▶ Check: L04-Q3

### RAII: acquisition is initialisation
**The C habit.** The `goto cleanup` chain:

```c
int run(void) {
    int rc = -1;
    char *buf = malloc(64);
    if (!buf) goto out;
    FILE *f = fopen("data.txt", "r");
    if (!f) goto free_buf;
    if (!parse(f, buf)) goto close_f;
    rc = 0;
close_f:  fclose(f);
free_buf: free(buf);
out:      return rc;
}
```

**The C++ idiom.** *Resource Acquisition Is Initialization* binds the lifetime of a resource that must be acquired before use to the lifetime of an object: the constructor acquires (or throws), the destructor releases [S006]. Another name for it is Scope-Bound Resource Management [S006]. With a class for each resource, the function above shrinks to "create objects, do work, return" — the compiler emits the cleanup on every path, in reverse order.

RAII is **not only about memory**: the definition covers heap memory, files, sockets, threads, locked mutexes and database connections [S006]. The standard library is full of RAII types: `std::string`, `std::vector`, `std::unique_ptr`, `std::lock_guard` [S006]. The classic mutex bug — `m.lock(); f(); if (!ok()) return; m.unlock();` leaks the lock on the early return or if `f()` throws — disappears with `std::lock_guard<std::mutex> lk(m);` [S006]. A class can also simply *hold* an RAII member, such as a `std::unique_ptr<int[]>`, and get cleanup for free (more in L05/L06) [S004].

**No `finally`.** Because destructors run during stack unwinding, C++ needs no `finally` block — RAII does the cleanup on exception paths too [S005].

▶ Check: L04-Q4

### Prefer scoped objects
**The C habit.** Anything non-trivial is allocated with `malloc` and passed around by pointer.

In C++, prefer *scoped* objects — locals and members — to heap allocation (R.5) [S001]. `Widget w{args};` is constructed on entry and destroyed at scope exit with no further code; `Widget* w = new Widget{args};` needs a matching `delete` on every path and leaks when one is missed or an exception intervenes. The Core Guidelines' resource rules start from RAII (R.1) and avoiding leaks (P.8, "Don't leak any resources") [S001].

Note that a scoped object can still *own* heap memory: a `std::vector<int>` local is a small scoped object whose destructor frees its heap buffer. "Scoped" is about *who decides the lifetime*, not where the bytes live. When you genuinely need dynamic lifetime, you will use smart pointers (L06), which are themselves scoped RAII objects.

Two more rules from the same guidelines that you already met in this lesson: give each resource an owner object, and let the owner's destructor — not the caller — release it [S001, S006].

▶ Check: L04-Q5

## Worked examples

### Example 1 — a Tracer shows construction and destruction order

```cpp
#include <iostream>
#include <string>
#include <utility>

class Tracer {
public:
    explicit Tracer(std::string name) : name_(std::move(name)) {
        std::cout << "acquire " << name_ << '\n';
    }
    ~Tracer() { std::cout << "release " << name_ << '\n'; }
    Tracer(const Tracer&) = delete;              // one owner per "resource"
    Tracer& operator=(const Tracer&) = delete;   // (copying is covered in L05)

private:
    std::string name_;
};

int main() {
    Tracer a{"A"};
    {
        Tracer b{"B"};
    }                       // b's scope ends: released here, before a
}                           // a released last
```
Output:
```
acquire A
acquire B
release B
release A
```

### Example 2 — a Buffer class over malloc
The class owns a `malloc`ed block, releases it in the destructor, has an `explicit` constructor and a `const` accessor. Copying is deleted (`= delete`) so two objects can never free the same block — L05 explains copies properly.

```cpp
#include <cstddef>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <new>

class Buffer {
public:
    explicit Buffer(std::size_t n)
        : data_(static_cast<unsigned char*>(std::malloc(n))), size_(n) {
        if (data_ == nullptr) throw std::bad_alloc{};   // can't establish the invariant
        std::memset(data_, 0, size_);                   // fine: raw bytes, not a class object
    }
    ~Buffer() {
        std::free(data_);
        std::cout << "released\n";
    }
    Buffer(const Buffer&) = delete;
    Buffer& operator=(const Buffer&) = delete;

    std::size_t size() const { return size_; }          // const: doesn't change the Buffer
    unsigned char* data() { return data_; }

private:
    unsigned char* data_;
    std::size_t size_;
};

bool write_header(std::size_t n) {
    Buffer buf{n};
    std::cout << "size = " << buf.size() << '\n';
    if (buf.size() < 32) return false;   // early return: no free() needed, no leak
    buf.data()[0] = 0x7f;
    return true;
}

int main() {
    // Buffer b = 16;      // error: the constructor is explicit
    write_header(16);
}
```
Output:
```
size = 16
released
```

### Example 3 — cleanup on the exception path

```cpp
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>

class Tracer {
public:
    explicit Tracer(std::string name) : name_(std::move(name)) {
        std::cout << "acquire " << name_ << '\n';
    }
    ~Tracer() { std::cout << "release " << name_ << '\n'; }
    Tracer(const Tracer&) = delete;
    Tracer& operator=(const Tracer&) = delete;

private:
    std::string name_;
};

int main() {
    try {
        Tracer r{"R"};
        throw std::runtime_error("boom");   // r is destroyed during unwinding...
    } catch (const std::exception& e) {     // ...before the handler runs
        std::cout << "caught: " << e.what() << '\n';
    }
}
```
Output:
```
acquire R
release R
caught: boom
```

## Common misconceptions
- **"RAII is only about memory."** It covers locks, files, sockets, threads, connections [S006].
- **"C++ needs `finally`."** Destructors run during unwinding; RAII replaces `finally` [S005].
- **"Destructors may report errors by throwing."** They must not throw [S005, S006].
- **"`memset` is a fine way to zero an object."** Not for class objects (C.90) — use constructors [S001].
- **"Single-argument constructors are harmless without `explicit`."** They enable silent conversions like `String s = 10;` (C.46) [S001].

## Summary
- A class keeps its invariant with private data and member functions; mark non-modifying members `const` (Con.2) [S001].
- Constructors initialise members (initialiser list) or throw; mark single-argument constructors `explicit` (C.46); never `memset` class objects (C.90) [S001, S006].
- Destructors run automatically at scope exit, on every path, in reverse order of construction, and must not throw [S006, S005].
- RAII ties any acquired resource — memory, files, locks, sockets — to an object's lifetime, replacing `goto cleanup` and `finally` [S006, S005].
- Prefer scoped (stack/member) objects to explicit heap allocation (R.5) [S001].

## Check questions

### L04-Q1
- subtopic: ST05
- type: short
- difficulty: 1
- question: `class Buffer` has a member function `std::size_t size()` that only reads the object. Which keyword must you add after its parameter list so that `size()` can be called on a `const Buffer&`? (one word)
- answer: const
- accept: const | `const`
- grading: 1 = const (Con.2: member functions are `const` unless they change observable state) [S001]; 0 otherwise (`constexpr`, `static`, `explicit` are wrong).

### L04-Q2
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: Given `class Buffer { public: Buffer(std::size_t n); /* … */ };` and `void send(const Buffer& b);`, what does the call `send(42);` do?
- options: A) Compile error: 42 is not a Buffer B) Compiles: silently constructs a temporary 42-byte Buffer and sends it C) Runtime error when `send` reads the buffer D) Calls `send` with a null buffer
- answer: B
- hint: What does a non-explicit single-argument constructor double as?
- grading: 1 = B. A non-`explicit` single-argument constructor is an implicit conversion from `std::size_t`; C.46 recommends `explicit`, which would make the call an error (A would then be right) [S001].

### L04-Q3
- subtopic: ST05
- type: true-false
- difficulty: 1
- question: A destructor that fails to release its resource should throw an exception so the caller finds out.
- answer: False
- grading: 1 = False. Destructors must not throw [S006, S005]; report the failure another way (log, explicit `close()` that returns a status) and do best-effort cleanup.

### L04-Q4
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: cpp
- question: Write an RAII class `FileStub` (a simulated file — no real I/O) whose constructor takes a name and prints `open <name>` and whose destructor prints `close <name>`; disable copying. Then write `void process(bool fail)` that opens `a`, then `b`, and if `fail` is true prints `early return` and returns; otherwise prints `done`. Call `process(true)` then `process(false)`. There must be no explicit close call anywhere.
- starter:
  ```cpp
  #include <iostream>
  #include <string>

  // TODO: class FileStub

  void process(bool fail) {
      // TODO
  }

  int main() {
      process(true);
      process(false);
  }
  ```
- expected:
  ```
  open a
  open b
  early return
  close b
  close a
  open a
  open b
  done
  close b
  close a
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <utility>

  class FileStub {
  public:
      explicit FileStub(std::string name) : name_(std::move(name)) {
          std::cout << "open " << name_ << '\n';
      }
      ~FileStub() { std::cout << "close " << name_ << '\n'; }
      FileStub(const FileStub&) = delete;
      FileStub& operator=(const FileStub&) = delete;

  private:
      std::string name_;
  };

  void process(bool fail) {
      FileStub a{"a"};
      FileStub b{"b"};
      if (fail) {
          std::cout << "early return\n";
          return;
      }
      std::cout << "done\n";
  }

  int main() {
      process(true);
      process(false);
  }
  ```
- answer: Constructor acquires/prints, destructor releases/prints; both locals are destroyed automatically in reverse order (`b` then `a`) on the early return and on the normal path [S006].
- grading: 1 = compiles, output matches, cleanup only in the destructor, copy disabled; 0.5 = output matches but cleanup is called manually or copy not disabled; 0 = doesn't compile / wrong order.

### L04-Q5
- subtopic: ST05
- type: explain
- difficulty: 2
- question: A colleague writes `Parser* p = new Parser{cfg}; p->run(); delete p;` inside a function and asks why the code review asked for `Parser p{cfg}; p.run();` instead. Give two concrete reasons, and say what happens in each version if `run()` throws.
- answer: (1) R.5: prefer scoped objects — the local `Parser` is destroyed automatically at scope exit, with no `delete` to forget on early returns or future edits [S001]. (2) If `run()` throws, the heap version never reaches `delete p;` — the `Parser` and everything it owns leak; the scoped version's destructor runs during stack unwinding, so cleanup happens without any `try`/`finally` [S005, S006]. (Also: less code, no possibility of double delete.)
- grading: 1 = scoped-lifetime reason AND correct exception behaviour of both versions; 0.5 = one of the two; 0 = claims both versions behave the same on exceptions.
