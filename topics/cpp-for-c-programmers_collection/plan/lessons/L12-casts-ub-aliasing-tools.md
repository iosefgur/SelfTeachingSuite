---
id: L12
title: "Casts, undefined behaviour, aliasing & detection tools"
subtopics: [ST14, ST15]
minutes: 45
prerequisites: [L02, L06, L07, L10]
---
## Objectives
By the end you can:
1. **Choose** the right named cast (`static_cast`, `dynamic_cast`, `const_cast`, `reinterpret_cast`) and **explain** what a C-style cast may silently turn into (ST14).
2. **Predict** the result of `dynamic_cast` on pointers (`nullptr`) and references (`std::bad_cast`) (ST14).
3. **Identify** strict-aliasing and union type-punning UB and **replace** it with `std::memcpy` or `std::bit_cast` (ST15).
4. **Spot** lifetime bugs: dangling references/views, invalidated pointers, wrong storage reuse (ST15).
5. **Configure** a debug build with extra warnings and ASan/UBSan, and **explain** what these tools can and cannot find (ST15).

## Theory

### Why C casts are dangerous in C++
In C, `(T)e` is the only cast you have, and you use it for everything: `void*` from `malloc`, `double` to `int`, dropping `const`, reading bytes as another type. C++ keeps that syntax, but it does not mean "convert sensibly". A C-style cast tries a list of conversions in order — `const_cast`, `static_cast`, `static_cast` followed by `const_cast`, `reinterpret_cast`, `reinterpret_cast` followed by `const_cast` — and silently uses the **first one that compiles** [S031]. So one innocent-looking `(char*)p` can strip `const` *and* reinterpret the bits, with no warning [S031]. It can even convert to a private base class, which no named cast allows [S031].

The Core Guidelines therefore say: avoid casts (ES.48), and if you must cast, use a named cast (ES.49) [S001]. Their example: a C cast from `B*` to an unrelated `D*` compiles, while `static_cast` refuses — the named cast turns a hidden bug into a compile error [S001]. Named casts are also easy to grep for [S032].

Your usual `-Wall -Wextra` will not point these out: GCC's `-Wold-style-cast` must be enabled separately; it warns on every C-style cast to a non-void type [S032].

Aside: the *function-style* cast `T(x)` with one argument is exactly a C cast [S031], and `S w(int(a));` declares a function, not an object (the "most vexing parse"); `S w{int(a)};` declares an object [S031].

▶ Check: L12-Q1

### The four named casts
Each named cast does one job, so the compiler can reject the others [S031]:

- **`static_cast<T>(e)`** — conversions the compiler can check at compile time: numeric conversions (`static_cast<int>(3.14)` is 3), enum ↔ integer, `void*` → `T*` from C APIs, and base → derived **without a run-time check** — if the object is not really a `Derived`, the result is UB [S031]. It cannot remove `const` or convert between unrelated pointer types [S031].
- **`dynamic_cast<T>(e)`** — checked at run time using RTTI; downcasts need a **polymorphic** source type (at least one virtual function). On failure, the pointer form returns `nullptr` and the reference form throws `std::bad_cast` [S031]. It costs time and is disabled by `-fno-rtti` for downcasts [S031, S032].
- **`const_cast<T>(e)`** — only adds/removes `const`/`volatile`. Removing `const` is allowed, but **modifying an object that was originally defined `const`** through the result is UB [S031]; the guideline is "don't cast away const" (ES.50) [S001].
- **`reinterpret_cast<T>(e)`** — reinterprets bits: pointer ↔ `std::uintptr_t`, object pointer ↔ object pointer, function pointer ↔ function pointer. It **cannot remove `const`** [S011], and the result is often unusable because of the aliasing rule (next section) [S011].

A C programmer's `(int*)malloc(n)` becomes `static_cast<int*>(std::malloc(n))` — or better, `std::vector<int>` [S032, S020].

▶ Check: L12-Q2, L12-Q3

### Strict aliasing and type punning
The classic C trick for reading a float's bits is `*(uint32_t*)&f`, or a `union { float f; uint32_t u; }`. In C++ both are undefined behaviour.

The **type-aliasing rule** says an object may be accessed only through an lvalue of its own (or a similar) type, its signed/unsigned variant, or `char`, `unsigned char` or `std::byte` [S011]. Reading a `float` through a `std::uint32_t*` is none of these, so it is UB — and optimisers use the rule to assume such pointers don't overlap [S011]. Accessing *any* object as raw bytes through `unsigned char*` is fine; that is how an endianness check works [S011].

Union punning is different between the languages: C allows reading a member other than the last one written, but in standard C++ that is UB; many compilers tolerate it as an extension, which is not a guarantee [S011].

The safe replacements copy the **object representation** instead of aliasing it [S011]:
- `std::memcpy(&n, &f, sizeof f);` — works in any standard;
- C++20 `std::bit_cast<std::uint32_t>(f)` from `<bit>` — same size, both types trivially copyable; returns a value [S011].

Don't trust silence: GCC's `-Wstrict-aliasing` (in `-Wall`) is a heuristic and can miss real violations [S019].

▶ Check: L12-Q4

### Object lifetime
C thinks in bytes: if storage of the right size exists, the struct "is there". C++ thinks in **objects with lifetimes**: an object's lifetime begins when its storage is suitable *and* its initialisation is complete, and ends when its destructor starts or its storage is released or reused [S011]. Using a pointer to the storage outside that window is allowed only in limited ways (e.g. as a `void*`); accessing members is UB [S011].

Consequences for C habits:
- Memory from `malloc` is not automatically an object of your class type. C++20 lets some simple ("implicit-lifetime") types be created implicitly by certain operations, but a class with constructors, a `std::string` member or virtual functions needs a real construction (placement `new`, or just `new`/containers) [S011].
- Reusing storage with the wrong type is UB: `B b; b.~B(); new (&b) T;` breaks when `~B()` runs again at scope end [S011].
- **Dangling**: a temporary dies at the end of the full-expression unless bound *directly* to a `const&`/`&&`; `std::string_view v = std::string("abc");` dangles [S011, S008].
- **Invalidation**: `int* p = &v[0]; v.push_back(x);` may leave `p` dangling if the vector reallocates — exactly like keeping a pointer across `realloc` [S008]. ES.65: don't dereference an invalid pointer [S001].

```cpp
// Fragment: lifetime bugs — do not run
std::string_view name = std::string("temp");   // view of a destroyed temporary
std::vector<int> v{1, 2, 3};
int* first = &v[0];
v.push_back(4);                                  // may reallocate
int x = *first;                                  // UB if it did
```

▶ Check: L12-Q6

### Finding UB: warnings and sanitizers
In C you probably build with `-Wall` and debug with printf or valgrind. Two upgrades:

**More warnings.** `-Wall` is *not* all warnings; GCC says some flags are not implied by it [S019]. A good baseline is `-std=c++20 -Wall -Wextra -Wpedantic` plus `-Wshadow -Wconversion -Wsign-conversion -Wcast-qual` and `-Wold-style-cast` [S019, S032]. In C++, `-Wconversion` does **not** report sign conversions unless you add `-Wsign-conversion` [S019]. `-Wpedantic` flags GNU extensions such as VLAs (`char buf[n];`), which GCC otherwise accepts in C++ although they are not standard C++ [S019, S020].

**Sanitizers** add run-time checks [S018]:
- **ASan** (`-fsanitize=address`): heap/stack/global out-of-bounds, use-after-free, use-after-scope, double free, leaks. It stops at the first error and reports where the memory was allocated and freed; roughly 2× slower; a **testing** tool, not production hardening [S018].
- **UBSan** (`-fsanitize=undefined`): signed overflow, misaligned or null access, bad shifts, statically known out-of-bounds indexing and more. By default it **reports and continues** (`-fno-sanitize-recover=` makes it abort) [S018].
- You must pass the flag when **compiling and linking** [S018].
- They catch only what they instrument, only on paths you actually execute; e.g. strict-aliasing violations are not among UBSan's checks [S018].
- ThreadSanitizer for data races comes in L14 [S025].

MSVC users get similar help from `/W4` and `/fsanitize=address`, and clang-tidy can check many Core Guidelines rules **[unsourced]**.

▶ Check: L12-Q5

## Worked examples

### Example 1 — the named casts in action
`static_cast` for a C API's `void*`, `dynamic_cast` in both forms, and the one legitimate `const_cast`: the object behind the `const int&` is not itself `const` [S031, S001].

```cpp
#include <cstdlib>
#include <iostream>
#include <typeinfo>

struct Base {
    virtual ~Base() = default;          // polymorphic: dynamic_cast may downcast
};

struct Derived : Base {
    const char* name() const { return "Derived"; }
};

void bump(const int& r) {
    // Allowed only because every caller passes a non-const int.
    ++const_cast<int&>(r);
}

int main() {
    int* p = static_cast<int*>(std::malloc(4 * sizeof(int)));   // C: implicit void* conversion
    if (p != nullptr) {
        std::cout << "malloc ok\n";
        std::free(p);
    }

    Base base;
    Derived derived;
    Base* b1 = &base;
    Base* b2 = &derived;

    if (dynamic_cast<Derived*>(b1) == nullptr) {
        std::cout << "b1: null\n";
    }
    if (Derived* d = dynamic_cast<Derived*>(b2)) {
        std::cout << "b2: " << d->name() << '\n';
    }

    try {
        Derived& dr = dynamic_cast<Derived&>(base);   // a reference cannot be null...
        std::cout << dr.name() << '\n';
    } catch (const std::bad_cast&) {                  // ...so failure throws
        std::cout << "bad_cast caught\n";
    }

    int n = 5;
    bump(n);
    std::cout << "n = " << n << '\n';
}
```
Output:
```text
malloc ok
b1: null
b2: Derived
bad_cast caught
n = 6
```
Had `n` been declared `const int n = 5;`, the same `bump(n)` would compile and be UB [S031].

### Example 2 — reading a float's bits without UB
The C-style pointer pun is shown only as a comment; both replacements copy the representation [S011].

```cpp
#include <bit>
#include <cstdint>
#include <cstring>
#include <iostream>

int main() {
    static_assert(sizeof(float) == sizeof(std::uint32_t));
    float f = 1.0f;

    // std::uint32_t bad = *reinterpret_cast<std::uint32_t*>(&f);  // UB: strict aliasing

    std::uint32_t via_memcpy = 0;
    std::memcpy(&via_memcpy, &f, sizeof f);                // any C++ standard

    const auto via_bit_cast = std::bit_cast<std::uint32_t>(f);   // C++20

    std::cout << std::hex << via_memcpy << '\n' << via_bit_cast << '\n';
}
```
Output (IEEE-754 `float`, as on all mainstream platforms):
```text
3f800000
3f800000
```

### Example 3 — invalidation fixed, then a sanitizer build
Keep an **index** (or re-take the pointer after growing) instead of a pointer across `push_back` [S008, S001].

```cpp
#include <cstddef>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> v{10, 20, 30};

    // int* first = &v[0];        // C habit: pointer into the buffer...
    std::size_t first = 0;        // ...an index survives reallocation

    for (int x = 40; x <= 200; x += 10) {
        v.push_back(x);           // may reallocate several times
    }
    std::cout << "value: " << v[first] << '\n';
}
```
Output:
```text
value: 10
```

A typical debug build for catching the bugs you didn't fix (compile **and** link with the flags) [S018, S019]:
```sh
clang++ -std=c++20 -g -O1 -fno-omit-frame-pointer -fsanitize=address,undefined -Wall -Wextra prog.cpp -o prog
./prog
```
What ASan reports for a use-after-free like this fragment [S018]:
```cpp
// Fragment — UB, shown only to explain the report
int read_after_free(int i) {
    int* array = new int[100];
    delete[] array;
    return array[i];          // heap-use-after-free
}
```
```text
ERROR: AddressSanitizer: heap-use-after-free ...
  (followed by the stack of the bad read, where the block was freed, and where it was allocated)
```

## Common misconceptions
- **"A C-style cast in C++ is just a `static_cast`."** It silently falls back to `reinterpret_cast` and/or `const_cast` [S031].
- **"`static_cast` checks downcasts."** It doesn't; a wrong downcast is UB. Only `dynamic_cast` checks [S031].
- **"`dynamic_cast` works on any class."** Downcasts require a polymorphic type [S031].
- **"Casting away const is fine if I'm careful / don't write."** Removing `const` is allowed; *modifying* an originally-const object is UB, and the guideline is not to do it at all [S031, S001].
- **"`reinterpret_cast` can strip const."** No — only `const_cast` can [S011].
- **"Union punning works as in C."** In C++ it is UB by the standard [S011].
- **"No warning means no aliasing bug."** `-Wstrict-aliasing` is heuristic [S019].
- **"`-Wall` enables all warnings."** Many useful flags are separate [S019].
- **"Sanitizers find all UB."** Only instrumented checks, only on executed paths [S018].
- **"Adding `-fsanitize` when compiling is enough."** You must link with it too [S018].
- **"If GCC compiles my VLA, it's valid C++."** It's a GNU extension; `-Wpedantic` flags it [S019].

## Summary
- A C-style cast picks the first of several conversions that compiles, including `reinterpret_cast` and `const_cast`; use named casts and `-Wold-style-cast` [S031, S032].
- `static_cast` = compile-time checked (unchecked downcast); `dynamic_cast` = run-time checked, needs a polymorphic type, `nullptr` or `std::bad_cast` on failure [S031].
- `const_cast` only changes qualifiers; writing to an originally-const object is UB; `reinterpret_cast` can't drop `const` [S031, S011].
- Pointer and union punning are UB in C++; copy bytes with `std::memcpy` or `std::bit_cast` [S011].
- Lifetimes matter: no dangling views/references, re-take pointers after container growth; build tests with `-Wall -Wextra -Wpedantic` + extra flags and ASan/UBSan — helpful, not complete [S011, S008, S019, S018].

## Check questions

### L12-Q1
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: Porting C code to C++, you meet `int *buf = (int *)malloc(n * sizeof *buf);`. Which named cast expresses exactly this conversion of `malloc`'s `void*` result?
- options: A) static_cast<int*> B) reinterpret_cast<int*> C) const_cast<int*> D) dynamic_cast<int*>
- answer: A
- grading: 1 = A. `void*` → `T*` is a `static_cast` conversion [S031]. B compiles but is the wrong tool (bit reinterpretation); C only changes qualifiers; D needs polymorphic class types.

### L12-Q2
- subtopic: ST14
- type: short
- difficulty: 2
- question: `struct Base { virtual ~Base() = default; }; struct Derived : Base {};` and `Base b; Base* pb = &b;`. What value does `dynamic_cast<Derived*>(pb)` produce?
- answer: A null pointer (`nullptr`), because the object is not a `Derived`. The reference form `dynamic_cast<Derived&>(b)` would throw `std::bad_cast` instead.
- accept: nullptr | null | a null pointer | null pointer | NULL
- hint: A pointer can represent "no object"; a reference cannot.
- grading: 1 = nullptr/null pointer; 0 = "the address of b", "UB", "throws".

### L12-Q3
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: cpp
- question: Replace every C-style cast in this program. Use a named cast where a conversion is really needed — and notice that one of the casts silently removes `const`: fix that one **without** `const_cast` or `reinterpret_cast`. The output must stay the same.
- starter:
  ```cpp
  #include <iostream>

  int main() {
      double avg = 7.9;
      int whole = (int)avg;            // C cast
      void* raw = &whole;
      int* ip = (int*)raw;             // C cast
      char grade = 'A';
      int code = (int)grade;           // C cast
      const char* name = "Ada";
      char* first = (char*)name;       // C cast
      std::cout << whole << ' ' << *ip << ' ' << code << ' ' << first[0] << '\n';
  }
  ```
- expected:
  ```
  7 7 65 A
  ```
- solution:
  ```cpp
  #include <iostream>

  int main() {
      double avg = 7.9;
      int whole = static_cast<int>(avg);      // explicit, intentional truncation
      void* raw = &whole;
      int* ip = static_cast<int*>(raw);       // void* back to its original type
      char grade = 'A';
      int code = static_cast<int>(grade);     // or simply: int code = grade;
      const char* name = "Ada";
      const char* first = name;               // no cast: keep the const
      std::cout << whole << ' ' << *ip << ' ' << code << ' ' << first[0] << '\n';
  }
  ```
- answer: `static_cast` for the `double`→`int`, `void*`→`int*` and `char`→`int` conversions; the `(char*)name` cast was really a `const_cast` [S031], so the right fix is to declare `first` as `const char*` and drop the cast.
- grading: 1 = no C casts left, three `static_cast`s (or an implicit `char`→`int`), `first` made `const char*`, output matches; 0.5 = output matches but uses `const_cast`/`reinterpret_cast` for `first`, or leaves one C cast; 0 = doesn't compile or writes through `first`.

### L12-Q4
- subtopic: ST15
- type: true-false
- difficulty: 1
- question: In standard C++, writing one member of a union and then reading a different member (to reinterpret the bits) is well-defined, exactly as in C.
- answer: False
- grading: 1 = False. Reading an inactive member is UB in standard C++ (compilers may tolerate it as an extension); use `std::memcpy` or `std::bit_cast` [S011].

### L12-Q5
- subtopic: ST15
- type: explain
- difficulty: 3
- question: A team lead says: "Our code compiles with `-Wall` without warnings, and the test suite passes under `-fsanitize=address,undefined`, so it has no undefined behaviour." Give at least three distinct reasons why this conclusion is wrong, and suggest what to add to the build or process.
- answer: (1) `-Wall` is not all warnings — `-Wextra`, `-Wpedantic`, `-Wconversion`/`-Wsign-conversion`, `-Wshadow`, `-Wold-style-cast` etc. must be enabled separately [S019, S032]. (2) Warnings such as `-Wstrict-aliasing` are heuristics and miss violations [S019]. (3) Sanitizers only check what they instrument — e.g. strict aliasing isn't a UBSan check; bounds only when known [S018]. (4) They only see paths the tests execute [S018]. (5) UBSan reports and continues by default, so a "passing" run may contain reports unless `-fno-sanitize-recover=` is used or the logs are checked [S018]. (6) Data races need TSan [S025]. Add: extra warning flags (+`-Werror`), `-fno-sanitize-recover`, better test coverage, TSan for threaded code, code review for aliasing/lifetime.
- grading: 1 = three or more distinct, correct reasons + a sensible improvement; 0.5 = two reasons or no improvement; 0 = accepts the claim or only one vague reason.

### L12-Q6
- subtopic: ST15
- type: short
- difficulty: 2
- question: After the statement `std::string_view v = std::string("abc") + "def";` what is `v`, in one word (and why)?
- answer: Dangling — the temporary `std::string` is destroyed at the end of the full-expression; a `string_view` does not extend its lifetime [S011, S008].
- accept: dangling | a dangling view | dangling view | dangling reference | dangling pointer
- grading: 1 = dangling (reason optional for auto-grade; teacher checks the reason if given); 0 = "valid", "abcdef", "copy".
