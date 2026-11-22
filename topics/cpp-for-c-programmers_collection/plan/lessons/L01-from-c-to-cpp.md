---
id: L01
title: "From C to C++: what breaks, what's safer"
subtopics: [ST01, ST02]
minutes: 36
prerequisites: []
---
## Objectives
By the end of this lesson you can:
1. **Identify** at least four constructs that compile as C but not as C++, or that compile in both with a different meaning (`void*` conversion, `sizeof 'a'`, `f()` vs `f(void)`, C++ keywords as identifiers, `const` linkage at namespace scope, jumping past an initialisation).
2. **Port** a C snippet to valid C++ using `static_cast` or a standard container instead of the implicit `void*` conversion.
3. **Replace** `#define` constants and function-like macros with `constexpr`, plain `enum` with `enum class`, and `NULL`/`0` with `nullptr`.
4. **Explain** what `{}`-initialisation rejects (narrowing) and **use** `auto` and range-`for` appropriately.

## Theory

### C++ is not a superset of C
**The C habit.** Many C programmers assume that renaming `foo.c` to `foo.cpp` is a free upgrade: "C++ is C plus classes, so my C must still compile." Stroustrup's own FAQ says this is false — C is *not* a strict subset of C++, although well-written C usually lies in the *common subset* of the two languages [S003].

**What actually breaks.** The most common failures when a C file meets a C++ compiler:

```c
/* All of this is valid C; every marked line is an error in C++. */
void* pv = malloc(10 * sizeof(int));
int*  pi = pv;                 /* implicit void* -> int*: C++ needs a cast        */
struct template { int new; };  /* 'template' and 'new' are C++ keywords           */
int class = 2;                 /* so is 'class'                                    */
void f();                      /* C (before C23): "unspecified arguments"          */
void g(void) { f(2); }         /* C++: f() means "no arguments", so f(2) is wrong  */
```

The `void*` rule is deliberate: C++ has stronger type checking, and the Core Guidelines cite exactly this rejected conversion as a reason to prefer C++ (CPL.1) [S001, S003]. `void f();` means "no parameters" in C++ (C23 finally agrees; older C does not) [S003, S020]. Calling an undeclared function is poor style in C and illegal in C++ [S003]. A `switch` or `goto` that jumps past a declaration with an initialiser (`case 1: int y = 2;`) is rejected in C++ — wrap the case body in braces [S020]. And a `const` object must be initialised in C++ [S020].

The fix is rarely hard; the danger is the mental model "C code *is* C++ code".

▶ Check: L01-Q1, L01-Q2

### Same code, different meaning
**The C habit.** "If it compiles under both compilers, it does the same thing." Compile errors are the *good* case — you notice them. The dangerous differences are the ones that compile silently with a different meaning [S020].

- **Character literals.** In C, `'a'` has type `int`, so `sizeof('a') == sizeof(int)` (typically 4). In C++, `'a'` is a `char`, so `sizeof('a') == 1` [S003, S020]. Code that used `sizeof 'x'` to mean "an int" changes behaviour without a diagnostic.
- **`const` at namespace scope.** `const int N = 10;` in a header has *external* linkage in C, so including the header in two `.c` files produces a duplicate-symbol link error. In C++ the same line has *internal* linkage — each translation unit gets its own private `N`, and it links fine [S020].
- **`inline`.** C requires an `extern` declaration in one translation unit to emit the out-of-line copy; C++ handles it automatically [S020].
- **`setjmp`/`longjmp`.** Jumping with `longjmp` over C++ frames that hold objects with non-trivial destructors is undefined behaviour — the destructors never run [S020]. C++ uses exceptions and destructors instead (L04, L11).

Mixing C and C++ object files in one program (`extern "C"`) is a separate topic — see L13.

▶ Check: L01-Q3

### nullptr, {}-initialisation and narrowing
**The C habit.** A null pointer is written `NULL` or `0`, and `int x = 3.7;` quietly stores `3`.

**`nullptr`.** C++11 added `nullptr`, a null-pointer literal with its own type that converts only to pointer types. Core Guideline ES.47 says to use `nullptr` rather than `0` or `NULL` [S001]. The reason shows up with overloading (L03): given `void f(int);` and `void f(char*);`, the call `f(0)` picks `f(int)` — `0` is an integer first, a null pointer second — whereas `f(nullptr)` can only pick the pointer overload [S001].

**Brace initialisation rejects narrowing.** C++ lets you initialise *anything* with braces: scalars, structs, containers [S004]:

```cpp
int a = 3.5;                    // C-style: compiles, silently truncates to 3
// int b{3.5};                  // error: narrowing conversion double -> int
std::vector<int> v{1, 2, 3};    // same syntax initialises a container
```

ES.23 prefers `{}` precisely because it rejects *narrowing* — conversions that may lose information, such as `double`→`int` or `int`→`char` [S001]. GCC diagnoses narrowing in braces by default (an error for constants like `3.5`, a warning otherwise; `-Wnarrowing` is part of `-Wall`) [S032]. So braces are not a style preference: they turn a silent C truncation into a compile-time diagnostic.

▶ Check: L01-Q4

### constexpr instead of macros; enum class instead of enum
**The C habit.** Constants are `#define SIZE 10`, small helpers are function-like macros, and enumerations are plain `enum`s whose constants are just `int`s.

**Constants.** `#define SIZE 10` becomes `constexpr int size = 10;` [S004]. The Core Guidelines say not to use macros for constants or functions (ES.31) and to use `constexpr` for values computed at compile time (Con.5) [S001]. A `constexpr` variable has a type, obeys scope and namespaces, and is visible in a debugger; a macro is text pasted by the preprocessor before the compiler sees any types.

**Functions.** `#define SQUARE(x) x*x` turns `SQUARE(1+2)` into `1+2*1+2`, which is `5` (our illustration of ES.31's warning). A `constexpr int square(int x)` receives the *value* `3` and returns `9` — and can still be evaluated at compile time [S001].

**Enumerations.** Prefer `enum class` (Enum.3): its enumerators are scoped (`Color::Red`, so two enums can both have `Red`) and do not convert implicitly to `int` [S001]. You convert explicitly with `static_cast<int>(c)` when you really need the number. Note the C/C++ difference even for plain enums: in C, enumeration constants have type `int` (before C23), in C++ they have the enumeration's type [S020].

▶ Check: L01-Q5

### auto and range-for
**The C habit.** Spell out every type and loop with an index:

```cpp
// C-style: long type names and an index loop
std::map<int, std::list<std::string>>::iterator i = m.begin();
for (int k = 0; k < v.size(); ++k) std::cout << v[k];   // signed vs unsigned compare
```

**`auto`** deduces a variable's type from its initialiser, which is most valuable for long iterator types: `auto i = m.begin();` [S004]. The type is still fixed at compile time — `auto` is not dynamic typing.

**Range-based `for`** replaces index loops that are prone to off-by-one errors: `for (auto& num : v) std::cout << num;` [S004]. It also sidesteps a classic C warning: `k < v.size()` compares a signed `int` with an unsigned size, and the Core Guidelines say not to mix signed and unsigned arithmetic (ES.100) [S001].

Choose the loop variable deliberately. `auto& x` declares a *reference* — another name for each element, so writing to `x` changes the container (references: L02) [S002]. `auto x` declares a fresh variable initialised from each element, so changes to `x` are lost; `const auto&` reads without copying.

Range-`for` works on a C array whose size the compiler can see (declared in the same scope), but not on a pointer you received from a function parameter: array-to-pointer decay loses the size, one of the type-safety holes the Core Guidelines list (P.4) [S001]. Containers (L07) don't decay.

▶ Check: L01-Q6

> **Sidebar — compile like you mean it.** From day one build your C++ with `-std=c++20 -Wall -Wextra -pedantic` (GCC/Clang). `-Wpedantic` reports GNU extensions that are not ISO C++ — for example VLAs — and `-Wall` is not "all" warnings [S019]. Lesson L12 covers the full tool set.

## Worked examples

### Example 1 — Porting a C snippet
The C original is in the comment. The literal port needs `static_cast`; the idiomatic port uses `std::vector`, which owns and frees its memory.

```cpp
// C original (valid C, rejected by a C++ compiler):
//     int *p = malloc(10 * sizeof *p);      /* implicit void* -> int* */
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <vector>

int main() {
    // 1) Literal port: the conversion from void* must now be explicit.
    int* p = static_cast<int*>(std::malloc(10 * sizeof(int)));
    if (p == nullptr) return 1;
    for (int i = 0; i < 10; ++i) p[i] = i;
    std::free(p);

    // 2) Idiomatic port: the container allocates and frees for us.
    std::vector<int> v(10);
    std::iota(v.begin(), v.end(), 0);   // fills 0, 1, ..., 9
    int sum = 0;
    for (int x : v) sum += x;

    std::cout << "sizeof('a') = " << sizeof('a') << '\n';   // 1 in C++ (sizeof(int) in C)
    std::cout << "sum = " << sum << '\n';
}
```
Output:
```
sizeof('a') = 1
sum = 45
```

### Example 2 — Macro vs constexpr vs enum class

```cpp
#include <iostream>

#define SQUARE(x) x * x                          // C habit: textual substitution

constexpr int square(int x) { return x * x; }   // typed, scoped, argument evaluated once

enum class Color { Red, Green };

int main() {
    std::cout << "macro: " << SQUARE(1 + 2) << '\n';   // expands to 1 + 2 * 1 + 2
    std::cout << "constexpr: " << square(1 + 2) << '\n';
    static_assert(square(3) == 9);                     // also usable at compile time

    Color c = Color::Green;
    // int n = c;                    // error: no implicit conversion from an enum class
    std::cout << "green = " << static_cast<int>(c) << '\n';
}
```
Output:
```
macro: 5
constexpr: 9
green = 1
```

### Example 3 — nullptr and overloads, brace-init

```cpp
#include <iostream>

void f(int)   { std::cout << "f(int)\n"; }
void f(char*) { std::cout << "f(char*)\n"; }

int main() {
    f(0);        // 0 is an int first: picks f(int), even if you "meant" a null pointer
    f(nullptr);  // nullptr converts only to pointer types: picks f(char*)

    // f(NULL) is deliberately not shown: NULL is defined differently by different
    // compilers and libraries, so the call may pick f(int) or be rejected as ambiguous.

    // int x{3.5};   // error: narrowing conversion from double to int inside {}
    //               // (int x = 3.5; would compile and silently store 3)
}
```
Output:
```
f(int)
f(char*)
```

## Common misconceptions
- **"C++ is a superset of C."** No: implicit `void*` conversions, C++ keywords used as identifiers, `f()` with arguments and jumps past initialisations are all rejected [S003, S020].
- **"If it compiles as both, it means the same."** `sizeof('a')`, namespace-scope `const` linkage and `inline` differ silently [S020].
- **"Macros are the way to make constants."** Use `constexpr` (ES.31, Con.5) [S001].
- **"`NULL` and `nullptr` are interchangeable."** `NULL`/`0` are integers to overload resolution; `nullptr` is only a pointer (ES.47) [S001].
- **"Brace-init is just style."** It rejects narrowing conversions that `=` silently performs [S001, S032].
- **"`longjmp` error handling is fine in C++."** It skips destructors — undefined behaviour [S020].

## Summary
- C is not a subset of C++: implicit `void*`→`T*`, keywords as names, `f()` meaning "no arguments" and jumps past initialisation break C code [S003, S020].
- Some code compiles in both with different meaning: `sizeof('a')` is 1 in C++, and namespace-scope `const` has internal linkage [S003, S020].
- Use `nullptr` for null pointers and `{}` initialisation, which rejects narrowing [S001, S032].
- Replace `#define` constants and function macros with `constexpr` variables and functions, and plain `enum` with `enum class` [S001, S004].
- Use `auto` for long types and range-`for` for whole-container loops; pick `auto&`, `const auto&` or `auto` deliberately [S004, S001].

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: Which of these lines is valid C but a compile error in C++?
- options: A) `const int n = 10;` at file scope B) `int* p = malloc(4 * sizeof(int));` C) `int x = 'a';` D) `for (int i = 0; i < 3; ++i) {}`
- answer: B
- hint: Look for an implicit conversion that C++'s stronger type checking refuses.
- grading: 1 = B (implicit `void*`→`int*` needs `static_cast` in C++). A compiles in both (only the linkage differs), C compiles in both (value 97), D is valid in both.

### L01-Q2
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: `sizeof('a')` gives the same value whether the file is compiled as C or as C++.
- answer: False
- grading: 1 = False with or without reason. In C `'a'` is an `int` (typically 4); in C++ it is a `char`, so the result is 1 [S003].

### L01-Q3
- subtopic: ST01
- type: explain
- difficulty: 2
- question: A header `limits.h` (your own, not the standard one) contains `const int MAX_CONN = 64;` and is included by two source files. Built as C, the link fails with a duplicate symbol; built as C++, it links fine. Explain why, and say why this kind of difference is more dangerous in general than a compile error.
- answer: In C a namespace(file)-scope `const` object has external linkage, so both translation units define the same external symbol → duplicate definition at link time. In C++ a namespace-scope `const` has internal linkage, so each TU gets its own private copy and nothing clashes [S020]. Differences that change meaning without a diagnostic (like this, or `sizeof('a')`) are worse than compile errors because nothing tells you the behaviour changed.
- grading: 1 = external (C) vs internal (C++) linkage explained AND the "silent change" point; 0.5 = linkage explained only, or vague "C++ treats const differently"; 0 = wrong cause (e.g. include guards, ODR of macros).

### L01-Q4
- subtopic: ST02
- type: short
- difficulty: 1
- question: Which C++ keyword should replace `NULL` and `0` when you mean "a null pointer"?
- answer: nullptr
- accept: nullptr | `nullptr`
- grading: 1 = nullptr; 0 otherwise (NULL, 0, nullptr_t are wrong).

### L01-Q5
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: cpp
- question: Port this C code to modern C++ with no macros and no plain `enum`. Keep the *intended* meaning (the C macro has a precedence bug), and print exactly the expected output.
  ```c
  #define LIMIT 4
  #define CUBE(x) x*x*x
  enum Mode { OFF, ON };

  printf("cube(1+1) = %d\n", CUBE(1+1));   /* prints 4, not 8! */
  printf("limit = %d\n", LIMIT);
  printf("on = %d\n", ON);
  ```
- starter:
  ```cpp
  #include <iostream>

  // TODO: constexpr constant 'limit', constexpr function 'cube', enum class 'Mode'

  int main() {
      // TODO: print the three lines
  }
  ```
- expected:
  ```
  cube(1+1) = 8
  limit = 4
  on = 1
  ```
- solution:
  ```cpp
  #include <iostream>

  constexpr int limit = 4;
  constexpr int cube(int x) { return x * x * x; }
  enum class Mode { Off, On };

  int main() {
      std::cout << "cube(1+1) = " << cube(1 + 1) << '\n';
      std::cout << "limit = " << limit << '\n';
      std::cout << "on = " << static_cast<int>(Mode::On) << '\n';
  }
  ```
- answer: `constexpr int limit = 4;`, `constexpr int cube(int x) { return x*x*x; }` (argument evaluated once, so `cube(1+1)` is 8), `enum class Mode { Off, On };` printed with `static_cast<int>(Mode::On)` because an `enum class` does not convert implicitly [S001, S004].
- grading: 1 = compiles, output matches, uses constexpr + enum class + static_cast; 0.5 = output matches but keeps a macro or a plain enum; 0 = doesn't compile or prints 4 for the cube.

### L01-Q6
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: What does `v` contain after this code?
  ```cpp
  std::vector<int> v{1, 2, 3};
  for (auto x : v) x *= 2;
  for (auto& y : v) y += 1;
  ```
- options: A) {2, 3, 4} B) {3, 5, 7} C) {2, 4, 6} D) It does not compile: `auto` cannot be used in a range-for
- answer: A
- hint: Which loop variable is a copy and which is another name for the element?
- grading: 1 = A. The first loop modifies copies (`auto x`), the second modifies the elements through references (`auto& y`). B assumes both loops modify v; C assumes only the first does; D is false — `auto` is the usual range-for spelling [S004].
