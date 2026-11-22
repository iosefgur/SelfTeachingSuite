---
id: L13
title: "Compilation model & interoperating with C"
subtopics: [ST16]
minutes: 45
prerequisites: [L03, L09]
---
## Objectives
By the end you can:
1. **Decide** what may go in a header (class definitions, inline functions, templates, `inline`/`constexpr` variables) and what belongs in a `.cpp`, and **explain** ODR violations, including the silent ones.
2. **Write** a dual-use C/C++ header with `#ifdef __cplusplus` / `extern "C"`, and **explain** why a missing `extern "C"` shows up as a link error.
3. **Expose** C++ functionality to C through `extern "C"` wrappers (member functions, overloads) and **wrap** C APIs in RAII C++ types.
4. **Describe** what C++20 modules change (`export module`, `import`, no macro export) and what they don't (namespaces).

## Theory

### Translation units, declarations, definitions, ODR
You know the C model: each `.c` file plus its expanded headers is compiled alone, and the linker matches symbols. C++ keeps that model — a **translation unit (TU)** is a source file after preprocessing [S013]. For ordinary (non-inline) functions and variables the rule is the C rule: exactly one definition in the whole program, otherwise usually a linker error [S013].

The **One Definition Rule (ODR)** adds a second category. Class types, enums, templates, inline functions and (C++17) inline variables may be *defined in several TUs* — that is why they can live in headers — but only if every definition is **token-for-token identical** with the same meaning [S013]. Member functions defined inside the class body are implicitly inline [S013].

Break that rule and the program is *ill-formed, no diagnostic required*: if `a.cpp` defines `struct S { int x; };` and `b.cpp` a different `struct S { int y; };`, the program typically links and then behaves unpredictably [S013]. The fix for file-local types and helpers is an **unnamed namespace**, which gives internal linkage — the C++ replacement for C's file-local `static` [S013, S016].

One more C difference: a `const` variable at namespace scope has **internal** linkage in C++ (external in C), so `const int N = 10;` in a header doesn't produce duplicate symbols [S020].

▶ Check: L13-Q5

### What goes in headers
The Core Guidelines turn the ODR into practical rules [S001]:
- **SF.2** — headers must not contain non-inline function or object definitions; a plain `int twice(int x) { ... }` in a header gives multiple-definition link errors once two TUs include it, just as in C [S001, S013].
- **SF.7** — no `using namespace` at global scope in a header; it leaks into every includer [S001].
- **SF.8** — use include guards; `#pragma once` is common but non-standard [S001].

Allowed in headers: class definitions, inline functions, templates, `inline`/`constexpr` variables [S013].

**Templates** need their definition visible where they are instantiated, so their bodies normally go in the header. A declaration in the `.h` with the definition in a `.cpp` gives "undefined reference" link errors — unless the `.cpp` explicitly instantiates every used type (`template class Widget<int>;`) and the header declares `extern template class Widget<int>;` [S023].

**Default arguments** belong on the declaration in the header; repeating them on the definition is a redefinition error [S021].

**Static data members**: before C++17, `static const int max = 8;` in a class needed an out-of-class definition once it was *odr-used* — e.g. bound to a `const int&` parameter. Since C++17, declare it `inline` or `constexpr` (static `constexpr` members are implicitly inline) [S013].

▶ Check: L13-Q2

### extern "C": linkage, not language
C++ **mangles** function names: the symbol encodes the parameter types so that overloads get different names [S002]. A C compiler doesn't. So if C++ code declares a C library function without help, it asks the linker for a mangled name that the C object file doesn't have — and the error appears at **link time**, not compile time [S002].

`extern "C"` changes the declaration's **language linkage**: calling convention and naming, so the symbol matches C [S012]. What it does **not** do [S012]:
- it doesn't compile the body as C — the body is still C++ and may use `std::cout`, classes, etc.;
- it allows no overloading: there is one C symbol per name;
- a namespace doesn't help: `extern "C" int f();` declared in two namespaces is the *same* function;
- the braces of `extern "C" { ... }` do not create a scope;
- members of classes declared inside the block keep C++ linkage.

`extern "C"` is not valid C, so a header shared by both languages hides it behind `__cplusplus`, which only C++ compilers define [S012, S002]:
```cpp
// mathlib.h — one header for C and C++
#ifndef MATHLIB_H
#define MATHLIB_H
#ifdef __cplusplus
extern "C" {
#endif

int c_add(int a, int b);
void run_callback(void (*cb)(int), int value);

#ifdef __cplusplus
}
#endif
#endif
```
For C headers you can't edit, wrap the include: `extern "C" { #include "legacy.h" }` [S002].

▶ Check: L13-Q3

### Calling C++ from C and C from C++
**C → C++.** C has no member functions and no overloading, so you give it named `extern "C"` wrappers that take an object pointer [S002]:
```cpp
// C++ side (fragment)
extern "C" double call_C_f(C* p, int i) { return p->f(i); }   // member function
extern "C" void print_i(int i) { print(i); }                  // overloads get
extern "C" void print_d(double d) { print(d); }               // distinct C names
```
C sees `C` only as an opaque pointer. C cannot do base/derived pointer adjustments: convert `Derived*` to `Base*` **in C++** before handing it to C, and never convert `Derived*` → `void*` → `Base*`, because the base subobject may be at a different address [S002]. The FAQ's other prerequisites: compile `main` with the C++ compiler and let it drive the link [S002].

**C++ → C.** Declare the C functions `extern "C"` (via the dual-use header) and then **wrap** the C interface in C++ in the calling code (CPL.3) [S001]. The typical wrapper is RAII: hold the C handle in `std::unique_ptr<handle, Deleter>` whose deleter calls the C close function, so it runs on every exit path [S007].

**Callbacks.** A captureless lambda converts to a plain function pointer, so it can be passed to C APIs such as `qsort`; a capturing lambda cannot [S009]. Pass state through the API's `void*` user-data parameter instead.

▶ Check: L13-Q4, L13-Q6

### Caution box — ABI details [unsourced]
Not tested; no source in this collection covers it. Only simple C-compatible structs (no virtual functions, no base classes with virtuals, all data with the same access) should be shared field-by-field with C — the FAQ's rule is in the section above [S002]. Two further practical rules **[unsourced]**: keep structs passed to C *standard-layout and trivially copyable*, and never let a C++ exception propagate out of an `extern "C"` function into C frames — catch everything at the boundary and return an error code (see L11).

### Modules (C++20)
Headers are textual inclusion; C++20 **modules** are an alternative [S013]. A module interface unit starts with `export module name;` and marks with `export` what importers may see; other code uses `import name;` [S013]. Unexported names have module linkage, so two modules can each have a private `helper` [S013].

```cpp
// hello.cppm — module interface unit (fragment, not runnable here)
export module hello;
export const char* greet() { return "hello"; }
const char* helper() { return "internal"; }   // not exported

// in another file:
//   import hello;
//   ... greet() ...      // OK
//   ... helper() ...     // error: not visible
```

What changes for a C programmer [S013]:
- **Named modules don't export macros.** `import hello;` gives you no `#define`s from it (header units — `import <iostream>;` — do keep macros).
- Legacy headers go into the **global module fragment**: `module;` followed by `#include`s, before `export module X;`.
- Modules are **orthogonal to namespaces**: a module can export `namespace mylib { ... }`; names are still qualified the same way.
- C++23 adds `import std;` [S013].

▶ Check: L13-Q1

## Worked examples

### Example 1 — extern "C" functions and a C-style callback in one file
In a real project the declarations come from the dual-use header above; here everything is in one TU so you can run it [S012, S009].

```cpp
#include <iostream>

extern "C" {
// C linkage: unmangled names, callable from C. The bodies are still C++.
int c_add(int a, int b) { return a + b; }

void run_callback(void (*cb)(int), int value) { cb(value); }
}

int main() {
    std::cout << "c_add: " << c_add(2, 3) << '\n';

    // A captureless lambda converts to a plain function pointer.
    run_callback([](int v) { std::cout << "callback: " << v << '\n'; }, 7);
}
```
Output:
```text
c_add: 5
callback: 7
```
Strictly, the standard treats C-linkage and C++-linkage function types as different, but in practice all major compilers treat them as the same type, which is what this relies on [S012].

### Example 2 — wrapping a C API in RAII
A simulated C library (in the `extern "C"` block) hands out a handle that must be closed. The C++ caller never calls `c_close` itself [S007, S001].

```cpp
#include <iostream>
#include <memory>

extern "C" {
struct c_handle {
    int uses;
};

c_handle* c_open(void);
int c_use(c_handle* h);
void c_close(c_handle* h);
}

// --- "library" implementation (would be compiled as C elsewhere) ---
namespace {
c_handle g_handle{0};
}

extern "C" c_handle* c_open(void) {
    g_handle.uses = 0;
    std::cout << "open\n";
    return &g_handle;
}

extern "C" int c_use(c_handle* h) { return ++h->uses; }

extern "C" void c_close(c_handle* h) {
    h->uses = 0;
    std::cout << "close\n";
}

// --- C++ wrapper ---
struct Closer {
    void operator()(c_handle* h) const noexcept { c_close(h); }
};
using Handle = std::unique_ptr<c_handle, Closer>;

int main() {
    Handle h(c_open());
    if (!h) {
        return 1;
    }
    std::cout << "use " << c_use(h.get()) << '\n';
}   // h's destructor calls c_close on every path, including exceptions
```
Output:
```text
open
use 1
close
```

### Example 3 — ODR-friendly constants
Both constants could live in a header included by many TUs [S013].

```cpp
#include <iostream>

struct Config {
    static constexpr int max = 8;   // C++17: implicitly inline, one definition program-wide
};

inline constexpr int limit = 64;    // inline variable: OK in a header

void show(const char* name, const int& value) {   // binding a reference odr-uses the constant
    std::cout << name << " = " << value << '\n';
}

int main() {
    show("max", Config::max);
    show("limit", limit);
}
```
Output:
```text
max = 8
limit = 64
```

The silent ODR violation this replaces (two files, links fine, UB) [S013]:
```cpp
// a.cpp
struct Point { int x; };
int get_x(const Point& p) { return p.x; }

// b.cpp — same name, different definition: ill-formed, no diagnostic required
struct Point { double y; int x; };
// Fix: give each file-local type an unnamed namespace, or distinct names:
// namespace { struct Point { double y; int x; }; }
```

## Common misconceptions
- **"`extern "C"` compiles the code as C."** It changes linkage only; the body is C++ [S012].
- **"`extern "C"` functions can be overloaded."** One C symbol per name [S012].
- **"A namespace gives an `extern "C"` function its own symbol."** Same entity in every namespace [S012, S016].
- **"A missing `extern "C"` is a compile error."** It's usually a link error, because of name mangling [S002].
- **"Class definitions in headers violate the ODR."** Identical class definitions in many TUs are allowed [S013].
- **"The linker always catches mismatched definitions."** ODR violations for classes/inline entities are no-diagnostic-required [S013].
- **"Put template definitions in the `.cpp` like normal functions."** Link errors unless explicitly instantiated [S023].
- **"`import` brings in macros like `#include`."** Named modules don't export macros [S013].
- **"Modules replace namespaces."** They are orthogonal [S013].

## Summary
- Non-inline functions/variables: one definition per program (C rule); classes, templates, inline functions/variables: identical definitions allowed in every TU — mismatches are silent UB [S013].
- Headers hold declarations, classes, inline functions, templates and `inline`/`constexpr` variables; guards, no global `using namespace` (SF.2/7/8) [S001, S013, S023].
- `extern "C"` = C linkage (no mangling, no overloading, namespaces don't separate names); guard it with `#ifdef __cplusplus`; missing it → link error [S012, S002].
- Expose C++ to C via `extern "C"` wrappers taking object pointers; wrap C APIs in RAII (`unique_ptr` + deleter); captureless lambdas work as C callbacks [S002, S001, S007, S009].
- Modules: `export module`/`import`, no macro export, global module fragment for legacy headers, independent of namespaces [S013].

## Check questions

### L13-Q1
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: After `import geometry;`, a macro `#define PI_APPROX 3.14` written in the named module `geometry`'s interface unit is available in the importing file, just as it would be after `#include "geometry.h"`.
- answer: False
- grading: 1 = False. Named modules don't export macros (only header units like `import <iostream>;` make macros visible) [S013]. Use `export constexpr double pi_approx = 3.14;` instead.

### L13-Q2
- subtopic: ST16
- type: mcq
- difficulty: 1
- question: Which of these, placed in a header included by several `.cpp` files of one program, causes a multiple-definition link error?
- options: A) struct Widget { int size() const { return n; } int n; }; B) inline int twice(int x) { return 2 * x; } C) template<class T> T twice(T x) { return 2 * x; } D) int twice(int x) { return 2 * x; }
- answer: D
- grading: 1 = D — a non-inline function definition must appear once per program (SF.2) [S001, S013]. A (class with in-class member, implicitly inline), B (inline) and C (template) may be repeated in identical form [S013].

### L13-Q3
- subtopic: ST16
- type: short
- difficulty: 2
- question: A C++ file calls `int crc32_update(int, const char*);` from a C library but declares it without `extern "C"`. Everything compiles. At which build stage does the error appear?
- answer: At link time (undefined reference / unresolved external), because C++ looks for a mangled symbol name that the C object file doesn't contain [S002].
- accept: link | link time | linking | linker | at link time | the linker | link stage
- grading: 1 = link time; 0 = compile time, run time, preprocessing.

### L13-Q4
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: cpp
- question: C code must use this C++ code, but C has neither overloading nor member functions. Add three `extern "C"` wrappers — `print_i(int)`, `print_d(double)` and `counter_add(Counter*, int)` (calls `Counter::add`, returns its result) — and call them from `main` exactly as C code would, to print the expected output.
- starter:
  ```cpp
  #include <iostream>

  void print(int i) { std::cout << "int " << i << '\n'; }
  void print(double d) { std::cout << "double " << d << '\n'; }

  class Counter {
  public:
      int add(int n) { total_ += n; return total_; }
  private:
      int total_ = 0;
  };

  // TODO: extern "C" wrappers print_i, print_d, counter_add

  int main() {
      Counter c;
      // TODO: call print_i(3), print_d(2.5), then print "total " + counter_add(&c, 5)
  }
  ```
- expected:
  ```
  int 3
  double 2.5
  total 5
  ```
- solution:
  ```cpp
  #include <iostream>

  void print(int i) { std::cout << "int " << i << '\n'; }
  void print(double d) { std::cout << "double " << d << '\n'; }

  class Counter {
  public:
      int add(int n) { total_ += n; return total_; }
  private:
      int total_ = 0;
  };

  extern "C" void print_i(int i) { print(i); }
  extern "C" void print_d(double d) { print(d); }
  extern "C" int counter_add(Counter* c, int n) { return c->add(n); }

  int main() {
      Counter c;
      print_i(3);
      print_d(2.5);
      std::cout << "total " << counter_add(&c, 5) << '\n';
  }
  ```
- answer: One `extern "C"` wrapper per overload with a distinct name, and a wrapper for the member function taking the object pointer as its first parameter, as the isocpp FAQ describes [S002].
- grading: 1 = three `extern "C"` wrappers with distinct names, member wrapper takes `Counter*`, output matches; 0.5 = output matches but a wrapper isn't `extern "C"` or overloads `extern "C"` names; 0 = doesn't compile / wrong output.

### L13-Q5
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: `a.cpp` contains `struct Rec { int id; };` and `b.cpp` contains `struct Rec { long long stamp; int id; };`. Both files define non-inline functions taking `const Rec&` that are called across the two files. What happens?
- options: A) Compile error: Rec is defined twice. B) Link error: duplicate symbol Rec. C) The program usually builds; the ODR is violated and behaviour is undefined, no diagnostic required. D) The linker keeps the first definition of Rec and everything works.
- answer: C
- grading: 1 = C [S013]. A: each TU sees only one definition; B: class definitions don't create linker symbols and may appear in several TUs; D is the "linker always catches it / picks one" misconception. Fix: unnamed namespace or distinct names [S013, S016].

### L13-Q6
- subtopic: ST16
- type: explain
- difficulty: 3
- question: You are adding C++ to a C codebase in both directions. (a) New C++ code must use the C library `db.h` (`db* db_open(const char*); int db_get(db*, int); void db_close(db*);`), whose header you may not modify. (b) Existing C code must use a new C++ class `Cache` that has virtual functions and an overloaded `put(int)` / `put(const char*)`. Describe the header(s) and wrapper code you would write for each direction and justify each choice.
- answer: (a) Include `db.h` inside `extern "C" { ... }` (or provide a dual-use wrapper header with `#ifdef __cplusplus` guards) so the names aren't mangled [S002, S012]; then wrap it in C++ (CPL.3) [S001]: a RAII type, e.g. `std::unique_ptr<db, DbCloser>` whose deleter calls `db_close`, so every exit path closes it [S007]. (b) Write a dual-use header declaring an opaque `typedef struct Cache Cache;` and `extern "C"` functions such as `Cache* cache_create(void); void cache_destroy(Cache*); void cache_put_int(Cache*, int); void cache_put_str(Cache*, const char*);` — distinct names because `extern "C"` can't overload, object pointer as first parameter because C has no member functions; implement them in a `.cpp` [S002]. C must not access `Cache`'s data (it has virtuals) and must receive the pointer type C++ expects (do any `Derived*`→`Base*` conversion in C++, not via `void*`) [S002]. Compile `main` with/link via the C++ compiler [S002].
- grading: 1 = both directions with extern "C" placement, RAII wrapper, distinct-name wrappers with object pointer, and at least one justification each; 0.5 = one direction complete, or both without justification; 0 = suggests compiling C++ as C or overloading extern "C" functions.
