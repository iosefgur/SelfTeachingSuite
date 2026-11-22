---
id: L06
title: "Dynamic memory & smart pointers"
subtopics: [ST07]
minutes: 45
prerequisites: [L04, L05]
---
## Objectives
By the end you can:
- **contrast** `new`/`delete` with `malloc`/`free`: constructors/destructors, throwing `new`, `delete[]`, never mixing the two, no `realloc`;
- **use** `std::unique_ptr` — `make_unique`, the array form, custom deleters for C resources — and **transfer** ownership with `std::move`;
- **apply** `std::shared_ptr` only for genuinely shared ownership and **break** cycles with `std::weak_ptr`;
- **choose** between smart-pointer and raw-pointer/reference parameters according to the Core Guidelines (R.30–R.37).

## Theory

### new/delete vs malloc/free
The C habit: `T *p = malloc(sizeof *p); if (!p) return -1; ... free(p);`. In C++, `new T(args)` both allocates **and runs the constructor**; `delete p` runs the destructor and then frees the memory [S002]. `malloc`/`free` know nothing about constructors and destructors, so the Core Guidelines say to avoid them in C++ (R.10) [S001].

Four rules a C programmer must re-learn [S002]:
- **Plain `new` throws** `std::bad_alloc` when it fails. A null check after `new` is dead code.
- **Arrays use `delete[]`.** Memory from `new T[n]` must be released with `delete[]`; using plain `delete` is undefined behaviour *even for `int`* [S002, S001 ES.61].
- **Never mix the families.** Don't `free()` what `new` gave you, or `delete` what `malloc` gave you.
- **No `realloc` on `new[]` memory** — a bitwise move breaks objects. Use `std::vector`, which grows correctly.

One habit you can drop: `delete` on a null pointer is a harmless no-op, so `if (p) delete p;` is redundant [S002].

```cpp
// fragment: C habits that are wrong or useless in C++
int* a = new int[10];
if (a == nullptr) { /* never true: new throws instead */ }
delete a;          // UB: must be delete[] a;
```

Even correct `new`/`delete` pairs leak on an early `return` or an exception — the same problem `goto cleanup` solved in C. The rest of this lesson hands the `delete` to an owner object.

▶ Check: L06-Q1

### unique_ptr: one owner, zero surprise
`std::unique_ptr<T>` (`<memory>`) owns one object and deletes it when the `unique_ptr` is destroyed, reset or reassigned [S007]. It is the RAII class from L04, ready-made [S004]. Create one with `std::make_unique<T>(args...)` [S007].

A `unique_ptr` is **move-only**: copying would create two owners, so the copy constructor is deleted. Ownership is passed on with `std::move`, after which the source is null [S007] — the "transfer ownership and null the source" fix from L05 [S017].

For arrays use the array form: `std::unique_ptr<int[]>` calls `delete[]` and offers `operator[]` [S007]; `std::make_unique<int[]>(n)` creates one. A plain `std::unique_ptr<int>` holding `new int[n]` would call the wrong `delete` [S007].

The deleter is a template parameter, so a `unique_ptr` can own **C resources** too: give it any callable that releases the pointer — `fclose` for a `FILE*`, `free` for `malloc`'d memory [S007]. The default deleter calls `delete`, which is wrong for `malloc`'d memory [S007]. Write the deleter as a small struct or lambda rather than taking the address of a library function.

One caution: a long linked list built from `unique_ptr<Node> next` members is destroyed recursively and can overflow the stack; cppreference shows an iterative destructor for that case [S007].

▶ Check: L06-Q2

### shared_ptr and weak_ptr
Sometimes ownership really is shared — several objects must keep a resource alive and nobody knows who finishes last. `std::shared_ptr<T>` keeps a **control block** with a strong count (owners) and a weak count; the object is destroyed when the last owning `shared_ptr` is destroyed or reset [S007]. `std::make_shared<T>(...)` allocates object and control block in one go [S007].

Three facts that trip people up:
- **Only the counts are thread-safe.** Different `shared_ptr` copies may be used in different threads, but the *pointee* gets no protection at all [S007].
- **Never create two `shared_ptr`s from the same raw pointer.** Each would get its own control block, and both would delete the object [S007]. Copy the existing `shared_ptr` instead.
- **Cycles leak.** If A holds a `shared_ptr` to B and B holds one to A, neither count reaches zero. Make one direction a `std::weak_ptr` (R.24) [S001].

A `weak_ptr` observes without owning: `lock()` returns a `shared_ptr` if the object is still alive, or an empty one if it is gone; `expired()` tells you which [S007]. The Core Guidelines default is still `unique_ptr`; use `shared_ptr` only when ownership is shared (R.20–R.21) [S001].

▶ Check: L06-Q3

### Ownership in interfaces
In C, a `T*` parameter tells you nothing: does the callee free it? keep it? Modern C++ makes the type carry the answer [S001]:

| Parameter | Meaning (Core Guidelines) |
|---|---|
| `T&` / `const T&` / `T*` | Non-owning: use the object during the call (I.11, F.7, R.3) |
| `std::unique_ptr<T>` by value | "I take ownership" — a sink (R.30–R.37) |
| `std::unique_ptr<T>&` | "I may reseat your pointer" (R.30–R.37) |
| `std::shared_ptr<T>` by value | "I will share ownership" (R.30–R.37) |

Ordinary functions that just *use* an object should take `T&` or `T*`, not a smart pointer (F.7): passing `shared_ptr` everywhere costs count updates and ties every function to one ownership policy [S001]. R.37 adds a subtle trap: don't pass a reference obtained from a global or aliased smart pointer that might be reset during the call [S001].

For legacy code that still owns through raw pointers, the Guidelines Support Library offers `gsl::owner<T*>` as a marker for readers and tools [S001].

▶ Check: L06-Q4

### No naked new
The resulting rule is short: no explicit `new`/`delete` outside a resource-managing class (ES.60, R.11) [S001]. Use `std::make_unique` / `std::make_shared` or a container instead. Your code then has no `delete` to forget, no `delete` vs `delete[]` to mix up, and every exit path cleans up.

History note: C++98 had `std::auto_ptr`, which "moved" by abusing the copy operations — passing it by value silently stole ownership, it used non-array `delete`, and it broke containers. It was deprecated in C++11 and **removed in C++17**; `unique_ptr` replaces it [S017]. If you meet `auto_ptr` in old code, port it to `unique_ptr` with explicit `std::move` at the transfer points.

▶ Check: L06-Q5

## Worked examples

### 1. Ownership transfer with unique_ptr
```cpp
#include <iostream>
#include <memory>
#include <utility>

struct D {
    D() { std::cout << "D ctor\n"; }
    ~D() { std::cout << "D dtor\n"; }
};

// takes ownership (sink) and hands it back to the caller
std::unique_ptr<D> sink(std::unique_ptr<D> p) {
    return p;
}

int main() {
    auto p = std::make_unique<D>();
    auto q = sink(std::move(p));      // ownership moves p -> parameter -> q
    std::cout << "p null: " << (p == nullptr) << '\n';
}                                      // q is destroyed here: exactly one "D dtor"
```
Output:
```
D ctor
p null: 1
D dtor
```
`D` is constructed once and destroyed once, with no `delete` written anywhere [S007].

### 2. C memory with a custom deleter
```cpp
#include <cstdlib>
#include <iostream>
#include <memory>

struct FreeDeleter {
    void operator()(void* p) const { std::free(p); }   // malloc'd memory -> free, not delete
};

int main() {
    std::unique_ptr<int[], FreeDeleter> buf(static_cast<int*>(std::malloc(4 * sizeof(int))));
    if (!buf) return 1;               // malloc can still return null
    for (int i = 0; i < 4; ++i) buf[i] = i + 1;
    int sum = 0;
    for (int i = 0; i < 4; ++i) sum += buf[i];
    std::cout << "sum = " << sum << '\n';
}                                     // FreeDeleter calls std::free here
```
Output:
```
sum = 10
```
The same pattern wraps `FILE*` with `fclose` or any C `xxx_open`/`xxx_close` pair [S007].

### 3. shared_ptr counts and weak_ptr expiry
```cpp
#include <iostream>
#include <memory>

int main() {
    std::weak_ptr<int> observer;
    {
        auto a = std::make_shared<int>(42);
        observer = a;                                   // weak: does not count
        std::cout << "count=" << a.use_count() << '\n';
        auto b = a;                                     // second owner
        std::cout << "count=" << a.use_count() << '\n';
        b.reset();                                      // b gives up ownership
        std::cout << "count=" << a.use_count() << '\n';
    }                                                   // last owner gone: int destroyed
    std::cout << "expired=" << observer.expired() << '\n';
}
```
Output:
```
count=1
count=2
count=1
expired=1
```
The `weak_ptr` never kept the object alive — which is exactly what makes it the cycle breaker [S007, S001].

## Common misconceptions
- **"I must check `new` for NULL."** Plain `new` throws `std::bad_alloc` [S002].
- **"`delete` vs `delete[]` doesn't matter for `int`."** It is UB for every type [S002].
- **"The default deleter is fine for `malloc`'d memory."** It calls `delete`; supply a `free` deleter [S007].
- **"`unique_ptr<int>` works for `new int[n]`."** Use `unique_ptr<int[]>` so `delete[]` is called [S007].
- **"`shared_ptr` makes the object thread-safe."** Only the reference count is [S007].
- **"Pass `shared_ptr` everywhere to be safe."** Take `T&`/`T*` unless the function shares ownership [S001].
- **"Two `shared_ptr`s from the same raw pointer are fine."** Two control blocks → double delete [S007].

## Summary
- `new`/`delete` run constructors/destructors; `new` throws, `new[]` needs `delete[]`, the families never mix, and `realloc` is replaced by `std::vector` [S002, S001].
- `std::unique_ptr` is the default owner: `make_unique`, move-only, `unique_ptr<T[]>` for arrays, custom deleters for C resources [S007].
- `std::shared_ptr` is for shared ownership only; counts are atomic but the pointee is not protected, and cycles need `weak_ptr` [S007, S001].
- Parameter types document ownership: `T&`/`T*` borrow, `unique_ptr<T>` by value sinks, `shared_ptr<T>` by value shares [S001].
- No naked `new`: use factories and containers; `auto_ptr` is gone since C++17 [S001, S017].

## Check questions

### L06-Q1
- subtopic: ST07
- type: true-false
- difficulty: 1
- question: After `int* p = new int[100];` a careful C++ programmer should write `if (p == nullptr) return -1;`, just like after `malloc`.
- answer: False
- grading: 1 = False. Plain `new` reports failure by throwing `std::bad_alloc`, so the null check can never fire [S002].

### L06-Q2
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: This C++ code was written with C habits and has two bugs (wrong `delete` form, and a leak on the early return):
  ```cpp
  int sum_squares(int n) {
      int* data = new int[n];
      for (int i = 0; i < n; ++i) data[i] = i * i;
      if (n > 1000) return -1;        // leaks data
      int s = 0;
      for (int i = 0; i < n; ++i) s += data[i];
      delete data;                    // should be delete[]
      return s;
  }
  ```
  Rewrite `sum_squares` so it owns the array with `std::unique_ptr<int[]>` created by `std::make_unique`, contains no `delete`, and the program prints `sum of squares = 30` for `n = 5`.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>

  int sum_squares(int n) {
      // your code: use std::make_unique<int[]>(n)
      return 0;
  }

  int main() {
      std::cout << "sum of squares = " << sum_squares(5) << '\n';
  }
  ```
- expected:
  ```
  sum of squares = 30
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <memory>

  int sum_squares(int n) {
      auto data = std::make_unique<int[]>(static_cast<std::size_t>(n));
      for (int i = 0; i < n; ++i) data[i] = i * i;
      if (n > 1000) return -1;        // no leak: data's destructor runs
      int s = 0;
      for (int i = 0; i < n; ++i) s += data[i];
      return s;                       // delete[] happens automatically
  }

  int main() {
      std::cout << "sum of squares = " << sum_squares(5) << '\n';
  }
  ```
- answer: `auto data = std::make_unique<int[]>(n);` — the array form calls `delete[]`, and the destructor runs on every return path, so both bugs disappear [S007, S002].
- grading: 1 = `unique_ptr<int[]>` (or `std::vector<int>`) owner, no `delete`, correct output; 0.5 = correct output but `unique_ptr<int>` (non-array form) or still a manual `delete[]`; 0 = leaks, wrong output or doesn't compile.

### L06-Q3
- subtopic: ST07
- type: mcq
- difficulty: 2
- question: What does the last line print?
  ```cpp
  auto a = std::make_shared<int>(5);
  auto b = a;
  {
      auto c = b;
  }
  std::weak_ptr<int> w = a;
  b.reset();
  std::cout << a.use_count();
  ```
- options: A) 0 B) 1 C) 2 D) 3
- answer: B
- grading: 1 = B. `c` is gone after its block, the `weak_ptr` does not count, and `b.reset()` drops one owner — only `a` remains [S007]. C counts the weak_ptr as an owner; D forgets `c`'s scope and the reset.

### L06-Q4
- subtopic: ST07
- type: short
- difficulty: 1
- question: A function `print_report(...)` only reads a `Report` object during the call; the caller owns the report through a `std::shared_ptr<Report>`. Following the Core Guidelines, what parameter type should `print_report` take?
- answer: `const Report&` — a non-owning reference; the caller passes `*ptr`. The function does not participate in ownership, so it should not take a smart pointer (F.7, R.30) [S001].
- accept: const Report& | const Report & | Report const& | Report const & | const Report&r
- grading: 1 = `const Report&` (accept `const Report*` with justification when teacher-graded: 0.5); 0 = `std::shared_ptr<Report>` in any form ("pass shared_ptr everywhere" misconception).

### L06-Q5
- subtopic: ST07
- type: explain
- difficulty: 2
- question: Explain what goes wrong here and give two ways to fix it:
  ```cpp
  Widget* raw = new Widget;
  std::shared_ptr<Widget> p1(raw);
  std::shared_ptr<Widget> p2(raw);
  ```
- answer: Each `shared_ptr` constructed from a raw pointer creates its own control block, so `p1` and `p2` each think they are the sole owner (count 1 each) and both delete the `Widget` → double delete, UB [S007]. Fixes: create the second as a copy (`auto p2 = p1;`) so they share one control block; better, avoid the naked `new` entirely: `auto p1 = std::make_shared<Widget>();` (ES.60/R.11, R.20–R.24) [S001, S007].
- grading: 1 = two control blocks → double delete explained, plus copy-the-shared_ptr fix and make_shared/no-naked-new fix; 0.5 = identifies double delete but only one fix or vague cause; 0 = thinks it is fine.
