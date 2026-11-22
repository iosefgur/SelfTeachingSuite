---
id: L10
title: "Inheritance, virtual functions & vtables"
subtopics: [ST12]
minutes: 45
prerequisites: [L04, L05, L06]
---
## Objectives
By the end you can:
1. **Map** a C ops table (`struct ops { void (*f)(void*); }` plus a table pointer in each object) onto a C++ abstract base class with virtual functions.
2. **Use** `override`, `final` and pure virtual functions (`= 0`), and **explain** what the compiler now checks that C cannot.
3. **Give** a polymorphic base a virtual (or protected non-virtual) destructor and **explain** the leak/UB otherwise.
4. **Predict** slicing and default-argument behaviour on virtual calls.
5. **Explain** qualitatively when a virtual call can be devirtualized (`final`, known dynamic type).

## Theory

### The vtable you already wrote in C
**The C habit.** Kernel-style C code models "objects with behaviour" with function pointers. The simplest form stores a function pointer in every object (`struct Worker { int stress; void (*work)(struct Worker*); }`) and calls `w.work(&w)`, passing the object as a `self` argument [S028]. Real code, such as the Linux kernel's `*_ops` structs, usually moves the pointers into one shared, read-only table and stores only a pointer to that table in each object: `p.vtable->bar(&p)` [S028]. At the machine level this is an indirect call: load the function pointer from the table, then `call` through it [S028].

**The C++ way.** `virtual` asks the compiler to build exactly that. In the typical implementation each class with virtual functions gets one static table with one entry per virtual function, pointing at the most-derived override; each object carries **one** hidden pointer (the vptr) to its class's table, set by the constructor [S017, S028]. `this` is passed automatically [S028]. A shared table keeps objects small — one pointer per object, regardless of how many virtual functions there are [S028].

Trace for `Base { virtual function1(); virtual function2(); }`, `D1` overriding `function1`, `D2` overriding `function2` [S017]:

| Table of | slot 0 (`function1`) | slot 1 (`function2`) |
|---|---|---|
| `Base` | `Base::function1` | `Base::function2` |
| `D1` | `D1::function1` | `Base::function2` |
| `D2` | `Base::function1` | `D2::function2` |

`Base* p = &d1; p->function1();` → follow `p`'s vptr to D1's table → slot 0 → `D1::function1`. The cost is a small indirect call, usually insignificant [S017]. (S002 and S017 count the extra steps differently — "two extra fetches" vs "three operations" — same mechanism, so remember the mechanism, not a number [S002, S017].)

▶ Check: L10-Q1

### virtual, override, final, = 0
**The C habit.** In C, nothing checks that the function you store in an ops table really has the right signature beyond the pointer type, and a forgotten entry is a NULL that crashes only when it is called [S028].

**The C++ way.**
- `virtual` in the base declares a function that derived classes may override; a call through a base pointer/reference dispatches on the object's dynamic type [S002].
- `override` on the derived function asks the compiler to verify that it really overrides something. Without it, an "override" that differs slightly — `f(double)` instead of `f(int)`, or a missing `const` — compiles silently as a **new, unrelated function**, and calls through the base still run the base version (Core Guidelines C.128) [S001]. Mark each overrider with exactly one of `virtual`, `override` or `final` [S001].
- `final` forbids further overriding of a function or further derivation from a class [S029].
- `= 0` makes a function **pure virtual**; a class with one is **abstract** and cannot be instantiated. A class with only pure virtuals acts as an interface [S002]. If a derived class forgets to implement one, it is abstract too, so trying to create it is a *compile-time* error — the C++ answer to C's NULL table entry [S028, S002].

```cpp
struct Base {
    virtual ~Base() = default;
    virtual void f(int);
    virtual int size() const;
};
struct Derived : Base {
    void f(double) override;   // error: does not override (parameter type differs)
    int size() override;       // error: does not override (missing const)
};
```

▶ Check: L10-Q2

### Virtual destructors
**The C habit.** In C you free a struct with a "destroy" function stored in the ops table, and you'd never forget to call it through the table.

**The C++ way.** `delete p` on a `Base*` (or a `std::unique_ptr<Base>` going out of scope) calls the destructor *through the static type*. If `~Base()` is not virtual and the object is really a `Derived`, only `~Base` runs: that is undefined behaviour, and in practice `Derived`'s members (say, a `std::string`) are never destroyed [S001]. Core Guidelines C.35: a base class destructor should be **either public and virtual, or protected and non-virtual** — the second option makes `delete` through a base pointer a compile error instead [S001]. C.127: a class with a virtual function should have a virtual or protected destructor [S001]; the C++ FAQ gives the same advice [S002].

The fix costs one line: `virtual ~Base() = default;` [S001]. Note that declaring a destructor suppresses the implicit move operations, which is one reason polymorphic bases often disable copying as well (L05) [S006]. GCC can warn about deletes through a base without a virtual destructor (`-Wdelete-non-virtual-dtor`, part of `-Wall`) [S032].

▶ Check: L10-Q4

### Slicing and copying polymorphic objects
**The C habit.** In C, copying a "derived" struct into a "base" struct (`struct base b = *(struct base*)&d;`) obviously copies only the base part, and the copy carries whatever table pointer you put there.

**The C++ way.** In C++ the same thing happens implicitly and silently: passing or assigning a `Derived` **by value** to a `Base` copies only the `Base` subobject — this is **slicing** [S001]. The copy is a genuine `Base`: its vptr points to `Base`'s table, so virtual calls on it run the `Base` versions (Worked example 3). The Core Guidelines say "don't slice" (ES.63) and recommend that polymorphic classes suppress public copying; if you need a polymorphic copy, provide a virtual `clone()` that returns a smart pointer (C.67) [S001]:

```cpp
class Shape {
public:
    virtual ~Shape() = default;
    virtual std::unique_ptr<Shape> clone() const = 0;   // polymorphic copy
protected:
    Shape() = default;
    Shape(const Shape&) = default;                       // no public copying -> no slicing
    Shape& operator=(const Shape&) = default;
};
```

The everyday rule: pass polymorphic objects **by reference or pointer** (`const Shape&`, `Shape*`, `std::unique_ptr<Shape>`), never by value [S001].

▶ Check: L10-Q5

### Default arguments on virtual functions
**The C habit.** C has no default arguments, so there is nothing to unlearn — but C programmers know that anything "filled in by the compiler" happens at the call site.

**The C++ way.** That intuition is exactly right: default arguments are inserted by the compiler at the call site [S022]. For virtual functions this has a surprising consequence: the **body** is chosen at run time by the dynamic type, but the **default argument** is chosen at compile time by the **static type** of the expression [S021]. An overrider does not inherit the base's defaults [S021]:

```cpp
struct Base    { virtual void f(int a = 7); };
struct Derived : Base { void f(int a) override; };

Derived d;
Base& b = d;
b.f();   // calls Derived::f(7): body from Derived, default from Base
d.f();   // error: Derived::f has no default argument
```

If `Derived` declared `f(int a = 9)`, then `b.f()` would still pass 7 and `d.f()` would pass 9. Avoid giving virtual functions default arguments, or keep them identical everywhere [S021].

▶ Check: L10-Q3

### Devirtualization and final
**The C habit.** An indirect call through a C function pointer is opaque to the optimiser in the general case.

**The C++ way.** Compilers can often turn a virtual call back into a direct call — **devirtualization** — and then inline it [S029]. Indirect calls cost more than direct ones because of branch prediction, instruction cache effects and, above all, because they block inlining and the optimisations that follow [S029]. Two situations allow it:
- **Known dynamic type**: calling on an object, not through a pointer/reference (`Dog d; d.speak();`) is devirtualized by MSVC, GCC and Clang without any help [S029].
- **No further overriders possible**: through a reference to a `final` class (or a call to a `final` function), only one implementation can run, so the call can be direct and inlined; this is handled reliably by major compilers [S029, S030]. So `final` is not only documentation [S029].

Beyond that, compilers differ: simple "obvious" cases are sometimes missed, and putting a class in an unnamed namespace *may* help on GCC [S030]. GCC's `-Wsuggest-final-types` / `-Wsuggest-final-methods` suggest where `final` would enable more devirtualization (most effective with LTO) [S032]. There are no guaranteed numbers here — the source articles recommend measuring your own code [S029].

▶ Check: L10-Q6

## Worked examples

### Example 1 — C ops table vs virtual functions
The C half is legal C++ too; it spells out by hand what `virtual` generates [S028].

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>

// ---- C style: a hand-written vtable ----
struct CAnimal;
struct CAnimalVtbl {
    const char* (*speak)(const CAnimal* self);
};
struct CAnimal {
    const CAnimalVtbl* vtbl;          // the "vptr", one per object
};
const char* dog_speak(const CAnimal*) { return "woof"; }
const char* cat_speak(const CAnimal*) { return "meow"; }
const CAnimalVtbl dog_vtbl = {dog_speak};   // one table per "class"
const CAnimalVtbl cat_vtbl = {cat_speak};

// ---- C++ style: the compiler builds the tables ----
struct Animal {
    virtual ~Animal() = default;
    virtual std::string speak() const = 0;   // pure virtual: Animal is abstract
};
struct Dog final : Animal {
    std::string speak() const override { return "woof"; }
};
struct Cat final : Animal {
    std::string speak() const override { return "meow"; }
};

int main() {
    CAnimal c_dog{&dog_vtbl};
    CAnimal c_cat{&cat_vtbl};
    const CAnimal* c_zoo[] = {&c_dog, &c_cat};
    for (const CAnimal* a : c_zoo)
        std::cout << "C: " << a->vtbl->speak(a) << '\n';   // explicit self

    std::vector<std::unique_ptr<Animal>> zoo;
    zoo.push_back(std::make_unique<Dog>());
    zoo.push_back(std::make_unique<Cat>());
    for (const auto& a : zoo)
        std::cout << "C++: " << a->speak() << '\n';        // implicit this, checked signatures
}
```
Output:
```
C: woof
C: meow
C++: woof
C++: meow
```

### Example 2 — the virtual destructor
Remove `virtual` from `~Base()` and deleting through the base pointer becomes undefined behaviour: typically only `~Base` would run and `Derived`'s members would never be destroyed (do not rely on any output in that case) [S001].

```cpp
#include <iostream>
#include <memory>

struct Base {
    virtual ~Base() { std::cout << "~Base\n"; }
};
struct Derived : Base {
    ~Derived() override { std::cout << "~Derived\n"; }
};

int main() {
    std::unique_ptr<Base> p = std::make_unique<Derived>();
}   // p deletes through Base*: the virtual destructor dispatches to ~Derived, which then runs ~Base
```
Output:
```
~Derived
~Base
```

### Example 3 — slicing and default arguments
```cpp
#include <iostream>
#include <string>

struct Base {
    virtual ~Base() = default;
    virtual void f(int a = 7) { std::cout << "Base::f(" << a << ")\n"; }
    virtual std::string name() const { return "Base"; }
};
struct Derived : Base {
    void f(int a) override { std::cout << "Derived::f(" << a << ")\n"; }
    std::string name() const override { return "Derived"; }
};

void describe_by_ref(const Base& b) { std::cout << "by ref: " << b.name() << '\n'; }
void describe_by_value(Base b)      { std::cout << "by value: " << b.name() << '\n'; }  // slices!

int main() {
    Derived d;
    Base& b = d;
    b.f();                 // body: Derived (dynamic type); default 7: Base (static type) [S021]
    describe_by_ref(d);    // no copy: dynamic type stays Derived
    describe_by_value(d);  // copies only the Base part: a real Base [S001 ES.63]
}
```
Output:
```
Derived::f(7)
by ref: Derived
by value: Base
```

## Common misconceptions
- **"Virtual functions are magic/slow."** It is the same mechanism you write by hand with a C ops table: a table lookup and an indirect call, usually an insignificant cost [S028, S017].
- **"Each object stores all its method pointers."** Typically one vptr per object; the table is shared by all objects of the class [S028, S017].
- **"C ops tables are just as safe."** In C a missing/NULL entry or a mismatched function fails at run time; C++ checks overriding (`override`) and refuses to instantiate abstract classes [S028, S001, S002].
- **"Every virtual call pays the vtable cost."** Compilers devirtualize when the dynamic type is provable, e.g. calls on objects or through `final` types [S029].
- **"`final` is only documentation."** It also lets the compiler make calls direct and inline them [S029].
- **"Through a base reference, the overrider uses its own default argument."** Defaults come from the static type [S021].
- **"A mistyped override is a compile error even without `override`."** Without `override` it silently declares a new function (C.128) [S001].

## Summary
- A C++ virtual function is the compiler-generated version of a C ops table: one shared table per class, one vptr per object, an indirect call through a slot [S028, S017].
- `override` turns silent signature mismatches into compile errors; `= 0` makes a class abstract so a "missing entry" cannot be instantiated; `final` stops further overriding/derivation [S001, S002, S029].
- A polymorphic base needs a public virtual or a protected non-virtual destructor; otherwise deleting a derived object through the base is UB [S001].
- Passing a polymorphic object by value slices it to the base; pass by reference/pointer and use `clone()` for polymorphic copies [S001].
- Default arguments of virtual functions follow the static type; compilers may devirtualize calls whose dynamic type is known or whose class/function is `final` [S021, S029, S030].

## Check questions

### L10-Q1
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: In the typical implementation, an object of a class with five virtual functions (no other data, single inheritance) contains how many hidden function-related pointers?
- options: A) Five — one function pointer per virtual function B) One — a vptr to a table shared by all objects of the class C) None — the table pointer is stored once per class, not per object D) Five per object plus one per class
- answer: B
- grading: 1 for B [S028, S017]. A is the "each object stores all its method pointers" misconception (that is the per-object C pattern, not the vtable); C forgets that the object must know its dynamic type.

### L10-Q2
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: If a base class declares `virtual int size() const;` and a derived class declares `int size();` (no `const`, no `override`), the compiler reports an error because the override does not match.
- answer: False — without `override` the derived `size()` is silently a new, unrelated function and calls through the base still run `Base::size`; adding `override` turns it into a compile error (C.128) [S001].
- grading: 1 for False; 0 for True.

### L10-Q3
- subtopic: ST12
- type: short
- difficulty: 2
- question: What does this print?
  ```cpp
  struct B { virtual ~B() = default; virtual int g(int x = 1) { return x; } };
  struct D : B { int g(int x = 2) override { return x * 10; } };
  D d;
  B& b = d;
  std::cout << b.g();
  ```
- answer: 10 — the body is `D::g` (dynamic type), but the default argument comes from the static type `B`, so `x = 1` [S021].
- accept: 10
- grading: 1 for 10; 0 for 20 (overrider's default — the misconception), 1 or 2.

### L10-Q4
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: cpp
- question: The starter program is buggy: it prints `rect area 0` instead of the real area, and destroying the object through `std::unique_ptr<Shape>` is undefined behaviour. Fix the class design (do not change `main`): make `Shape` a proper polymorphic base whose `area` and `name` are pure virtual, make `Rect` really override them (and let the compiler check it), and make destruction run both destructors.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>

  struct Shape {                                   // buggy base
      ~Shape() { std::cout << "~Shape\n"; }
      virtual int area() const { return 0; }
      virtual std::string name() const { return "shape"; }
  };

  struct Rect : Shape {
      int w, h;
      Rect(int w_, int h_) : w(w_), h(h_) {}
      int area() { return w * h; }                 // meant to override...
      std::string name() const { return "rect"; }
      ~Rect() { std::cout << "~Rect\n"; }
  };

  int main() {
      std::unique_ptr<Shape> s = std::make_unique<Rect>(3, 4);
      std::cout << s->name() << " area " << s->area() << '\n';
  }
  ```
- expected:
  ```
  rect area 12
  ~Rect
  ~Shape
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>

  struct Shape {
      virtual ~Shape() { std::cout << "~Shape\n"; }
      virtual int area() const = 0;
      virtual std::string name() const = 0;
  };

  struct Rect final : Shape {
      int w, h;
      Rect(int w_, int h_) : w(w_), h(h_) {}
      int area() const override { return w * h; }
      std::string name() const override { return "rect"; }
      ~Rect() override { std::cout << "~Rect\n"; }
  };

  int main() {
      std::unique_ptr<Shape> s = std::make_unique<Rect>(3, 4);
      std::cout << s->name() << " area " << s->area() << '\n';
  }
  ```
- answer: Three fixes: `virtual ~Shape()` so deleting through `Shape*` runs `~Rect` then `~Shape` (C.35/C.127); `int area() const override` — the missing `const` made the original a new function (C.128), and `override` makes the compiler check it; `= 0` makes `Shape` abstract so a derived class that forgets an implementation cannot be instantiated [S001, S002].
- hint: Compare the two `area` signatures character by character.
- grading: 1 = virtual destructor, `const` fixed, `override` used, pure virtuals, correct output; 0.5 = correct output but no `override` or `Shape` not abstract; 0 = destructor still non-virtual, wrong output, or `main` changed.

### L10-Q5
- subtopic: ST12
- type: mcq
- difficulty: 2
- question: What does this print?
  ```cpp
  struct Logger { virtual ~Logger() = default; virtual std::string tag() const { return "log"; } };
  struct FileLogger : Logger { std::string tag() const override { return "file"; } };
  void use(Logger l) { std::cout << l.tag(); }
  int main() { FileLogger f; use(f); }
  ```
- options: A) file B) log C) It does not compile: a FileLogger cannot be passed as a Logger D) Undefined behaviour: the vptr still points to FileLogger's table
- answer: B
- grading: 1 for B: passing by value copies only the `Logger` subobject (slicing); the copy is a real `Logger`, so `tag()` returns "log". Fix: take `const Logger&` (ES.63) [S001]. A assumes virtual dispatch survives copying; D is the belief that the copied vptr keeps the derived table.

### L10-Q6
- subtopic: ST12
- type: explain
- difficulty: 3
- question: A colleague argues: "We must keep our C-style function-pointer tables in the hot path, because every C++ virtual call goes through the vtable and can never be inlined." Assess this claim. Explain when a C++ compiler can turn a virtual call into a direct (and inlinable) call, what `final` contributes, and what you would actually do before deciding.
- answer: The claim is too strong. A virtual call is the same indirect-call mechanism as a C ops table [S028]; its cost comes mainly from being indirect, which blocks inlining [S029]. Compilers can devirtualize when (a) the dynamic type is known, e.g. a call on an object rather than through a pointer/reference, or (b) no other override is possible — the class or function is `final` (or, on GCC, possibly a class in an unnamed namespace) [S029, S030]. `final` therefore enables direct calls and inlining, not just documentation [S029]; GCC's `-Wsuggest-final-types` can suggest where to add it [S032]. Compilers differ in the less obvious cases, so no guarantees beyond these [S030]. Before deciding: mark leaf classes `final`, keep the safety benefits (`override`, abstract classes), and measure the actual hot path rather than assuming [S029].
- grading: 1 = names both conditions (known dynamic type, `final`/no further overriders), says `final` enables devirtualization/inlining, and recommends measuring instead of assuming; 0.5 = only one condition, or no mention of measuring/compiler variability; 0 = agrees that virtual calls are always slow, or claims compilers always devirtualize.
