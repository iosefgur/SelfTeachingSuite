---
id: L03
title: "Overloading, default arguments & namespaces"
subtopics: [ST04]
minutes: 36
prerequisites: [L01, L02]
---
## Objectives
By the end of this lesson you can:
1. **Write** overload sets and **predict** which overload a call selects (including ambiguous calls), knowing that overloads cannot differ only by return type.
2. **Place** default arguments correctly — in the declaration (header), trailing parameters only, never referring to other parameters — and **predict** the resulting calls.
3. **Replace** C prefix naming and file-scope `static` with namespaces and unnamed namespaces, and avoid `using namespace` in headers.
4. **Explain** why overloaded functions need name mangling, and why that matters for `extern "C"` (bridge to L13).

## Theory

### Overloading instead of name suffixes
**The C habit.** C has one function per name, so families of functions get suffixes: `abs`, `labs`, `fabs`; `add_int`, `add_double` (our framing of the familiar C library pattern).

**The C++ idiom.** Several functions may share a name in the same scope as long as the compiler can tell them apart by their *parameter types* [S017]:

```cpp
int    add(int x, int y);        // add(1, 2)     -> this one
double add(double x, double y);  // add(1.2, 3.4) -> this one
```

At each call the compiler performs *overload resolution*: it picks the overload whose parameters best match the argument types [S017]. Two things are compile errors rather than silent surprises [S017]:
- **Undifferentiable overloads.** Overloads must differ in their parameters. `int parse(const char*);` and `double parse(const char*);` differ only in the return type, so they cannot coexist.
- **Calls with no match or no single best match** — an *ambiguous* call.

Default arguments (next section) can create ambiguity: with `void foo(int x = 0);` and `void foo(double d = 0.0);`, the call `foo()` matches both equally well and is rejected [S022].

Overloading is also what makes `std::cout << x` work for every type — each `<<` is a different overload (operators: L08).

▶ Check: L03-Q1

### Default arguments
**The C habit.** To add a parameter to a widely-used C function you either change every caller or add `foo_ex()`.

**The C++ idiom.** A *default argument* is used when the caller omits a trailing argument: `void print(int x, int y = 4);` lets callers write `print(1)` — the compiler inserts the default at the call site [S022]. The rules are strict [S021, S022]:
- **Trailing only.** Once a parameter has a default, every later one needs one too; `int x(int = 1, int);` is an error. You can't skip a middle argument: `f(1, , 3)` is not C++.
- **Declare it once, in the declaration.** Best practice: put the default in the header declaration, not in the `.cpp` definition. Repeating it — even with the same value — is a redefinition error.
- **Adding later is allowed.** A later redeclaration in the same scope may *add* defaults for parameters that had none: `void f(int, int); void f(int, int = 7);` then `f(3)` calls `f(3, 7)` [S021].
- **No references to other parameters**: `int f(int a, int b = a);` is an error [S021].
- **Not part of the function type.** `int f(int = 0);` has type `int(int)`, so a function pointer `int (*p)(int) = &f;` must always be called with an argument — defaults don't travel through function pointers [S021].
- The default expression is evaluated at each call that omits it [S021].

Virtual functions add one more twist (the static type picks the default) — see L10.

▶ Check: L03-Q2

### Namespaces instead of prefixes
**The C habit.** Every public name in a C library carries a prefix to avoid clashes: `mylib_init()`, `mylib_free()`.

**The C++ idiom.** A namespace gives names a scope: `namespace mylib { void init(); void free(); }`, called as `mylib::init()` [S016]. Namespaces can be reopened in several files, members can be defined outside the block with a qualified name (`void mylib::init() { … }`), and C++17 allows nesting shorthand `namespace a::b::c { }` [S016].

Two ways to avoid typing the prefix [S016]:
- **using-declaration** — `using mylib::init;` brings *one* name into the current scope.
- **using-directive** — `using namespace mylib;` makes *all* names visible to unqualified lookup; it does not prevent conflicts, it just postpones them to the point of use.

A namespace alias shortens long names: `namespace fs = std::filesystem;` [S016].

**Headers.** Never write `using namespace` at global scope in a header (Core Guideline SF.7; `std::literals` is the exception): every file that includes your header inherits the directive and may suddenly get clashes or a different overload [S001, S016]. In a `.cpp` file, or inside a function, a using-directive only affects that file or scope.

Argument-dependent lookup is why `std::cout << x` finds `std::operator<<` without a `std::` prefix: function names are also looked up in the namespaces of the argument types [S016].

▶ Check: L03-Q3

### Unnamed namespaces replace file-static
**The C habit.** Helpers and globals private to one `.c` file are declared `static`:

```c
static int counter;              /* visible only in this file */
static void bump(void) { ++counter; }
```

**The C++ idiom.** Put them in an *unnamed* namespace. Its members have internal linkage — exactly like C's file-scope `static` — and an unnamed namespace is the preferred C++ replacement for it [S016]:

```cpp
namespace {                      // unique to this translation unit
    int counter = 0;
    void bump() { ++counter; }
}
```

It works for types too (a `struct` cannot be declared `static`), so all file-private things live in one place.

**Not in headers.** An unnamed namespace in a header gives every including `.cpp` its own private copy of everything inside — almost never what you want; SF.21 says don't do it [S001].

**Inline namespaces** are a different tool: members of an `inline namespace` behave as members of the enclosing namespace. Libraries use this for versioning — with `namespace lib { inline namespace v2 { void f(); } namespace v1 { void f(); } }`, a call `lib::f()` reaches `lib::v2::f`, while old code can still name `lib::v1::f` explicitly [S016].

▶ Check: L03-Q4

### Why the linker sees different names
**The C habit.** In C the symbol in the object file is simply the function's name (`add`), so two functions with the same name in one program is a link error.

C++ needs several `add` functions, and several `init` functions in different namespaces, to coexist in one program. The compiler therefore encodes the parameter types (and namespace) into the linker symbol — *name mangling* — so each overload gets a distinct symbol [S002, S012].

That is exactly what C code cannot call: a C compiler emits and expects the plain name. The bridge is `extern "C"`, which gives a function *C language linkage*: C naming and calling conventions, no mangling [S012]. The price follows directly: since an `extern "C"` function's symbol is just its name, `extern "C"` functions **cannot be overloaded**, and putting one in a namespace does not give it a distinct symbol [S012].

You will use this in L13 (interop with C). For now remember the chain: overloading ⇒ mangling ⇒ C cannot see C++ names ⇒ `extern "C"` gives up overloading to be callable from C.

▶ Check: L03-Q5

## Worked examples

### Example 1 — an overload set

```cpp
#include <iostream>

int add(int x, int y) { return x + y; }
double add(double x, double y) { return x + y; }

int main() {
    std::cout << add(1, 2) << '\n';       // int arguments    -> add(int, int)
    std::cout << add(1.2, 3.4) << '\n';   // double arguments -> add(double, double)
}
```
Output:
```
3
4.6
```

### Example 2 — default arguments in the declaration, and adding one later

```cpp
#include <iostream>

// --- what would be in print.h ---
void print(int x, int y = 4);        // the default lives in the declaration

// --- what would be in print.cpp ---
void print(int x, int y) {           // NOT repeated: writing "= 4" here again is an error
    std::cout << x << ' ' << y << '\n';
}

void f(int a, int b);
void f(int a, int b = 7);            // a later declaration may ADD a default

void f(int a, int b) { std::cout << a << ' ' << b << '\n'; }

int main() {
    print(1);       // compiler inserts y = 4 at this call site
    print(1, 9);
    f(3);           // uses the default added by the second declaration
}
```
Output:
```
1 4
1 9
3 7
```

### Example 3 — namespaces, an unnamed namespace and an inline namespace

```cpp
#include <iostream>

namespace mylib {                 // C: void mylib_init(void);
    void init();
}
void mylib::init() { std::cout << "init\n"; }   // defined outside with a qualified name

namespace lib {
    inline namespace v2 { void f() { std::cout << "v2\n"; } }   // current version
    namespace v1        { void f() { std::cout << "v1\n"; } }   // old version, still nameable
}

namespace {                       // C: static int counter; static void bump(void);
    int counter = 0;
    void bump() { ++counter; }
}

int main() {
    mylib::init();
    lib::f();                     // inline namespace: this is lib::v2::f
    bump();
    bump();
    std::cout << "counter = " << counter << '\n';
}
```
Output:
```
init
v2
counter = 2
```

## Common misconceptions
- **"Overloads can differ only by return type."** They must differ in their parameters [S017].
- **"Repeat the default in the header and the .cpp."** A default may be given once; repeating it is a redefinition error [S021, S022].
- **"I can skip a middle argument."** Only trailing arguments can be omitted [S022].
- **"Defaults are part of the signature / survive function pointers."** They are not part of the function type and are lost through pointers [S021].
- **"`using namespace std;` in a header is harmless."** It leaks into every file that includes the header (SF.7) [S016, S001].
- **"An unnamed namespace is not the same as `static`."** It gives internal linkage, just like file-scope `static` [S016].

## Summary
- Overloads share a name and differ in parameter types; overload resolution picks the best match, and ambiguous calls are errors [S017, S022].
- Default arguments: trailing only, written once in the declaration, may be added later, can't use other parameters, not part of the function type [S021, S022].
- Replace `prefix_name` with `prefix::name`; prefer using-declarations, and never `using namespace` at global scope in a header [S016, S001].
- An unnamed namespace replaces file-scope `static` (internal linkage); keep it out of headers; inline namespaces version libraries [S016, S001].
- Overloading needs name mangling; `extern "C"` turns it off, so `extern "C"` functions cannot be overloaded [S012].

## Check questions

### L03-Q1
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: `int parse(const char* s);` and `double parse(const char* s);` can be declared in the same scope as two overloads of `parse`.
- answer: False
- grading: 1 = False. Overloads must be distinguishable by their parameters; a different return type alone is not enough, so the second declaration is an error [S017].

### L03-Q2
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: `net.h` declares `void connect(const char* host, int port = 80);` and `net.cpp` defines `void connect(const char* host, int port = 80) { /* … */ }` (which also includes `net.h`). What happens?
- options: A) Fine — the two defaults have the same value B) Compile error in `net.cpp`: the default argument is redefined C) The default in the `.cpp` file takes precedence for all callers D) Link error: two definitions of the default
- answer: B
- hint: How many times may a default for the same parameter be specified in one translation unit?
- grading: 1 = B. A later declaration may add a default for a parameter that has none, but may never redefine one — even with the same value; put it only in the header declaration [S021, S022]. A is the "repeat it in both places" misconception.

### L03-Q3
- subtopic: ST04
- type: short
- difficulty: 1
- question: Write the using-**declaration** that makes only `std::string` (and nothing else from `std`) usable without the `std::` prefix.
- answer: `using std::string;`
- accept: using std::string; | using std::string | using ::std::string; | using ::std::string
- grading: 1 = `using std::string;` [S016]; 0 = `using namespace std;` (that is a using-directive and brings in every name).

### L03-Q4
- subtopic: ST04
- type: exercise
- difficulty: 2
- language: cpp
- question: In C you would write `describe_int`, `describe_double` and `describe_str`. Write instead a namespace `geo` containing three overloads of `describe` — for `int`, `double` and `const char*` — then, in `main`, use a using-declaration (not `using namespace`) so that the calls `describe(5); describe(2.5); describe("hi");` print exactly the expected output.
- starter:
  ```cpp
  #include <iostream>

  namespace geo {
      // TODO: three overloads of describe
  }

  int main() {
      // TODO: using-declaration, then the three calls
  }
  ```
- expected:
  ```
  int 5
  double 2.5
  text hi
  ```
- solution:
  ```cpp
  #include <iostream>

  namespace geo {
      void describe(int v)         { std::cout << "int " << v << '\n'; }
      void describe(double v)      { std::cout << "double " << v << '\n'; }
      void describe(const char* v) { std::cout << "text " << v << '\n'; }
  }

  int main() {
      using geo::describe;   // brings in the whole overload set named describe
      describe(5);
      describe(2.5);
      describe("hi");
  }
  ```
- answer: Three overloads inside `namespace geo`, selected by argument type (`int`, `double`, `const char*`) via overload resolution; `using geo::describe;` brings the name (all its overloads) into `main` [S017, S016].
- grading: 1 = compiles, output matches, overloads in `geo`, using-declaration; 0.5 = output matches but uses `using namespace geo;` or suffix names; 0 = doesn't compile / wrong output.

### L03-Q5
- subtopic: ST04
- type: explain
- difficulty: 2
- question: Your C++ library has `double scale(double)` and `int scale(int)`. A C team asks you to make both callable from C by wrapping them in `extern "C"` under the same name `scale`. Explain why this cannot work and what you would offer instead.
- answer: Overloads need distinct linker symbols, which C++ obtains by name mangling (encoding parameter types). `extern "C"` gives C language linkage — the symbol is just the plain name — so two `extern "C"` functions named `scale` would be the same symbol; `extern "C"` functions cannot be overloaded [S012, S002]. Offer differently named `extern "C"` wrappers, e.g. `scale_d(double)` and `scale_i(int)`, each calling the matching C++ overload (details in L13) [S002].
- grading: 1 = mangling/one-symbol-per-name reason AND distinct-name wrappers; 0.5 = only one of the two; 0 = claims it works or blames C's lack of `double`.
