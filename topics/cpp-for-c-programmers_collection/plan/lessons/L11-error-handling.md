---
id: L11
title: "Error handling: exceptions, error codes, optional/variant/expected"
subtopics: [ST13]
minutes: 45
prerequisites: [L04, L09]
---
## Objectives
By the end you can:
1. **Throw** purpose-designed exception types, **catch** them by reference, and **explain** how RAII makes stack unwinding leak-free.
2. **Distinguish** errors (throw or return an error) from bugs (`assert`) and from normal control flow.
3. **Use** `std::optional` for "maybe a value" and `std::variant` + `std::visit` instead of tagged unions, and **describe** C++23 `std::expected` for "value or reason".
4. **Justify** an error-handling policy for a given context (exceptions vs value-based results vs error codes), citing arguments on both sides.

## Theory

### What C does and what goes wrong
**The C habit.** A C function reports failure through its return value (`-1`, `NULL`, a negative code) and often stores details in a global such as `errno` (Windows: `GetLastError`, COM: `HRESULT`) [S005]. Every caller must check, every layer must pass the code upward by hand, and cleanup is a `goto cleanup;` ladder. The weak point is that **nothing forces the check**: a caller can silently ignore the return value or the global, and the program carries on with bad data until it crashes or produces wrong results [S005]. Sentinels add their own trap — when `-1` or `0` is also a legitimate result, the caller cannot tell "not found" from "found it".

For non-local exits C has `setjmp`/`longjmp`. In C++ that is dangerous: jumping over frames that hold objects with non-trivial destructors is undefined behaviour, because the destructors are skipped [S020]. So the C "big jump" is off the table; C++ needs a mechanism that *runs* destructors on the way out.

C++ offers two families of answers, and the rest of the lesson covers both: **exceptions** (failure travels automatically to whoever can handle it) and **value-based results** (`std::optional`, `std::variant`, C++23 `std::expected`) that make the failure case part of the return type so it cannot be overlooked [S005, S014, S027].

▶ Check: L11-Q3

### Exceptions the modern way
**The C habit.** `if (rc != 0) { cleanup(); return rc; }` repeated in every layer.

**The C++ way.** Core Guidelines rules [S001]:
- **E.2** — throw an exception when a function cannot do its assigned job.
- **E.3** — use exceptions for error handling only, not for normal control flow (e.g. not to "return" a found index).
- **E.6** — use RAII to prevent leaks: while an exception propagates, **stack unwinding** destroys every automatic object in the exited frames, so destructors release resources; C++ has no `finally` and does not need one [S001, S005].
- **E.14** — throw purpose-designed types (derived from `std::exception`, e.g. `std::invalid_argument` or your own), not `int`s or string literals [S001, S005].

Microsoft's guidance adds [S005]: an exception cannot be silently ignored (if no handler is found, `std::terminate` is called); **throw by value, catch by reference** (`catch (const std::exception& e)` — catching by value copies and can slice); don't catch what you can't handle; **never let an exception escape a destructor** (destructors must not throw — also [S006]); use `noexcept` for no-fail functions, e.g. move constructors, as in S006's rule-of-five example [S006]. Cost: near zero when nothing is thrown; throwing costs real work per unwound frame, which matters only in hot loops with frequent failures or memory-constrained systems — measure [S005].

**Bugs are not errors.** A violated precondition (index out of range because of a logic mistake, a null that "cannot happen") is a programming bug: check it with `assert`, not an exception. Use exceptions for failures that can happen in correct code — bad input, missing file [S005]. (S005's own introduction recommends exceptions for logic errors too, then advises `assert` for conditions indicating bugs; the course follows the latter.)

▶ Check: L11-Q1, L11-Q4

### optional and variant
**The C habit.** "Maybe a value" is a sentinel, a `bool` + out-parameter, or a nullable pointer. "One of several types" is a tagged union: `struct { enum { CIRCLE, RECT } tag; union { Circle c; Rect r; }; }` — read the wrong member and you get silent UB.

**`std::optional<T>` (C++17).** Holds a `T` or nothing; the value is stored **inside** the optional — no heap allocation [S027]. A default-constructed optional, or one assigned `std::nullopt`, is empty [S027]. Test it with `if (opt)` or `has_value()`; read it with `*opt`, `value()` or `value_or(fallback)` [S027]. Crucially, `*opt` on an empty optional is **undefined behaviour** — it does not check; `value()` checks and throws `std::bad_optional_access` [S027]. cppreference: "A common use case for optional is the return value of a function that may fail." [S027] What it cannot do is say *why* it failed [S027, S014].

**`std::variant<Ts...>` (C++17).** A type-safe union: it holds exactly one of its alternatives, inline [S027]. Microsoft's modern-C++ overview recommends it over raw unions [S004]. Access:
- `std::visit(f, v)` calls `f` with whichever alternative is active — the tag switch is generated for you and every alternative must be handled for the call to compile;
- `std::get<T>(v)` throws `std::bad_variant_access` if `T` is not active; `std::get_if` returns a null pointer instead; `index()` and `std::holds_alternative<T>` report the active one [S027].

A surprise from overload rules: initialising `std::variant<std::string, const void*>` from `"abc"` picks the `const void*` alternative, because the array decays to a pointer [S027] (shown in Worked example 2).

▶ Check: L11-Q2, L11-Q3

### expected (C++23)
**The C habit.** `int parse(const char** s, double* out)` returns 0/-1 and writes the value through an out-parameter; the caller may ignore the status and read garbage from `*out` [S014].

**The C++23 way.** `std::expected<T, E>` (header `<expected>`) holds either the expected value `T` or an error `E`; it is never valueless, and the storage is inline [S014]. Return an error with `std::unexpected(e)` [S014]. Access mirrors `optional`: `has_value()`/`operator bool`; `*e` and `e->` are **UB** when it holds an error; `value()` throws `std::bad_expected_access`; `error()` returns the reason; `value_or(v)` gives a fallback [S014]. Monadic members `and_then`, `transform`, `or_else` chain steps without `if` ladders [S014].

The difference from `optional`: `optional` says "no value"; `expected` says "no value, **and here is why**" [S014, S027]. This compiler course targets C++20, so the example below is a fragment only (adapted from cppreference's `parse_number` [S014]):

```cpp
// C++23: needs -std=c++23 or /std:c++latest — not runnable here
#include <cerrno>
#include <cmath>
#include <cstdlib>
#include <expected>
#include <string_view>

enum class parse_error { invalid_input, overflow };

auto parse_number(std::string_view& str) -> std::expected<double, parse_error> {
    const char* begin = str.data();
    char* end;
    double retval = std::strtod(begin, &end);
    if (begin == end)
        return std::unexpected(parse_error::invalid_input);
    if (std::isinf(retval))
        return std::unexpected(parse_error::overflow);
    str.remove_prefix(static_cast<std::size_t>(end - begin));
    return retval;
}
// caller:  if (auto r = parse_number(sv)) use(*r); else report(r.error());
```

Its C ancestor, for contrast — the status can be ignored and `*out` read anyway [S014]:

```c
/* returns 0 on success, -1 on error; *out valid only on success */
int parse_number(const char **s, double *out);
```

`expected` is a tool for expected, local failures — it does not replace exceptions everywhere [S014].

▶ Check: L11-Q2

### Choosing a policy
The sources **disagree in emphasis**, and that disagreement is the lesson:
- **Exceptions-first.** Microsoft: "In modern C++, in most scenarios, the preferred way to report and handle both logic errors and runtime errors is to use exceptions." [S005] Its overview of modern C++ says the same [S004]. Arguments: errors can't be ignored, intermediate layers need no plumbing, RAII cleans up, the happy path is fast [S005].
- **Value-based / no exceptions.** The Core Guidelines agree exceptions are the default for most code, but E.25–E.28 address environments that cannot use them: simulate RAII with `valid()`-style checks, consider fail-fast `abort()`, and use error codes systematically [S001]. `std::optional` and `std::expected` provide typed, non-ignorable results without throwing [S027, S014]. Even S005 suggests error codes in performance-critical loops where detection and handling sit close together [S005].

Criteria to weigh — and to argue with in your answers:
1. **Expected vs exceptional failure.** "Key not found" or "user typed letters" is routine → `optional`/`expected`. "Disk vanished mid-save" deep in a call chain → exception [S001 E.3, S014].
2. **Distance between detection and handling.** Far apart, many layers → exceptions; immediate caller handles it → value-based result [S005, S014].
3. **Environment.** Hard real-time, memory-constrained or exception-disabled builds → value-based results / error codes / fail-fast [S001, S005].
4. **Boundaries with C.** Exceptions cannot be handled by C callers; at a C API boundary translate to error codes (detail is [unsourced] — see L13).
5. **Bugs** → `assert` regardless of policy [S005].

There is no universally correct answer; a good answer names the context and justifies the choice.

▶ Check: L11-Q5

## Worked examples

### Example 1 — exceptions + RAII
`parse_int` checks digits by hand (so the message is exact) and throws a standard, purpose-designed type. The `Tracer` shows unwinding: when the exception leaves the `try` block, `t` is destroyed *before* the handler runs. Output order: `acquire T`, `42`, `release T`, then the error line.

```cpp
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>

struct Tracer {
    std::string name;
    explicit Tracer(std::string n) : name(std::move(n)) { std::cout << "acquire " << name << '\n'; }
    ~Tracer() { std::cout << "release " << name << '\n'; }   // never throws
};

// Accepts only non-empty strings of digits (no overflow check: keep inputs short).
int parse_int(const std::string& s) {
    if (s.empty()) throw std::invalid_argument("not a number: (empty)");
    int value = 0;
    for (char c : s) {
        if (c < '0' || c > '9') throw std::invalid_argument("not a number: " + s);
        value = value * 10 + (c - '0');
    }
    return value;
}

int main() {
    try {
        Tracer t("T");
        std::cout << parse_int("42") << '\n';
        std::cout << parse_int("abc") << '\n';     // throws: t is released during unwinding
        std::cout << "never printed\n";
    } catch (const std::invalid_argument& e) {      // catch by reference
        std::cout << "error: " << e.what() << '\n';
    }
}
```
Output:
```
acquire T
42
release T
error: not a number: abc
```

### Example 2 — optional and variant
`find_index` returns an empty optional instead of a sentinel; the variant replaces a tagged union and `std::visit` replaces the `switch (tag)`. The last line demonstrates the string-literal surprise [S027].

```cpp
#include <cstddef>
#include <iostream>
#include <optional>
#include <string>
#include <variant>
#include <vector>

std::optional<int> find_index(const std::vector<std::string>& v, const std::string& key) {
    for (std::size_t i = 0; i < v.size(); ++i)
        if (v[i] == key) return static_cast<int>(i);
    return std::nullopt;                          // "no value" — no magic number
}

struct Rect   { int w, h; };
struct Square { int side; };
using Shape = std::variant<Rect, Square>;         // was: struct { int tag; union { ... }; }

struct AreaOf {                                   // one overload per alternative
    int operator()(const Rect& r) const   { return r.w * r.h; }
    int operator()(const Square& s) const { return s.side * s.side; }
};

int main() {
    std::vector<std::string> names{"ann", "bob", "cy"};
    if (auto idx = find_index(names, "cy"))
        std::cout << "index: " << *idx << '\n';   // *idx is safe: we just tested it
    std::cout << "missing -> " << find_index(names, "zed").value_or(-1) << '\n';

    std::vector<Shape> shapes{Rect{3, 4}, Square{3}};
    for (const Shape& s : shapes)
        std::cout << "area " << std::visit(AreaOf{}, s) << '\n';

    std::variant<std::string, const void*> y("abc");
    std::cout << "literal -> alternative " << y.index() << '\n';   // 1: const void*, not std::string!
}
```
Output:
```
index: 2
missing -> -1
area 12
area 9
literal -> alternative 1
```

### Example 3 — the C++23 `expected` version of a C parser
See the fragment in the theory section *expected (C++23)*: the C `int parse_number(const char**, double*)` lets the caller ignore the status, while `std::expected<double, parse_error>` makes the value reachable only through `has_value()`/`value()` (or UB via `*` if you skip the check) and carries the reason in `error()` [S014]. For the cppreference inputs `"42"`, `"42abc"`, `"meow"`, `"inf"` it yields 42, 42, *invalid input*, *overflow* [S014].

## Common misconceptions
- **"Exceptions are always slow."** Near-zero cost when nothing is thrown; the cost is in the throw [S005].
- **"Use exceptions for bugs like a null dereference."** Bugs are checked with `assert`; exceptions are for errors that can occur in correct programs [S005].
- **"Catch by value."** Catch by reference — by value copies and can slice [S005].
- **"Throwing from a destructor is fine."** Destructors must not throw [S005, S006].
- **"Exceptions are a neat way to return a found result."** Not for normal control flow (E.3) [S001].
- **"`*opt` / `*e` checks for emptiness."** Both are UB when empty/erroneous; `value()` checks and throws [S027, S014].
- **"`optional` can tell me why it failed."** It can't; that's `expected` (or an exception) [S014, S027].
- **"`expected` replaces exceptions everywhere."** It suits expected, local failures; policy depends on context [S014].
- **"Unions are fine for variant data."** Use `std::variant` — type-safe, checked access [S004, S027].

## Summary
- C error codes and `errno`-style globals can be silently ignored, and `longjmp` skips C++ destructors (UB) [S005, S020].
- Throw purpose-designed types when a function can't do its job, catch by reference, never throw from destructors; RAII makes unwinding leak-free [S001, S005, S006].
- `assert` is for bugs; exceptions are for errors in correct code, not for normal control flow [S005, S001].
- `std::optional` (maybe a value), `std::variant` + `std::visit` (type-safe union) and C++23 `std::expected` (value or reason) store inline; `*` is unchecked, `value()` throws [S027, S014].
- Exceptions-first (S004/S005) vs value-based/no-exception policies (S001 E.25–E.28, S014, S027) is a design choice driven by failure frequency, distance to the handler, environment and C boundaries.

## Check questions

### L11-Q1
- subtopic: ST13
- type: mcq
- difficulty: 1
- question: Which handler follows the recommended practice for catching standard exceptions?
- options: A) `catch (std::exception e)` B) `catch (const std::exception& e)` C) `catch (std::exception* e)` D) Only `catch (...)`, because exception types should not be named
- answer: B
- grading: 1 for B — throw by value, catch by reference [S005]. A is the "catch by value" misconception (copies and slices derived exceptions); C would only match thrown pointers.

### L11-Q2
- subtopic: ST13
- type: true-false
- difficulty: 1
- question: For an empty `std::optional<int> o;`, the expression `*o` throws `std::bad_optional_access`.
- answer: False — `*o` on an empty optional is undefined behaviour; it does not check. `o.value()` is the checked access that throws `std::bad_optional_access` (the same split exists for `std::expected`) [S027, S014].
- grading: 1 for False; 0 for True.

### L11-Q3
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: cpp
- question: This C function returns the first even number in an array, and `0` when there is none — but `0` is itself even, so the caller cannot tell the cases apart:
  ```c
  int first_even(const int *a, size_t n) {
      for (size_t i = 0; i < n; ++i)
          if (a[i] % 2 == 0) return a[i];
      return 0;   /* "not found" ... or found 0? */
  }
  ```
  Rewrite it as `std::optional<int> first_even(const std::vector<int>& v)` and complete `main` so that it prints the expected output for the three test vectors.
- starter:
  ```cpp
  #include <iostream>
  #include <optional>
  #include <vector>

  // TODO: std::optional<int> first_even(const std::vector<int>& v)

  int main() {
      std::vector<std::vector<int>> tests{{3, 4, 5}, {1, 0, 7}, {1, 3, 5}};
      for (const auto& t : tests) {
          // TODO: print "first even: <n>" or "no even number"
      }
  }
  ```
- expected:
  ```
  first even: 4
  first even: 0
  no even number
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <optional>
  #include <vector>

  std::optional<int> first_even(const std::vector<int>& v) {
      for (int x : v)
          if (x % 2 == 0) return x;
      return std::nullopt;
  }

  int main() {
      std::vector<std::vector<int>> tests{{3, 4, 5}, {1, 0, 7}, {1, 3, 5}};
      for (const auto& t : tests) {
          if (auto e = first_even(t))
              std::cout << "first even: " << *e << '\n';
          else
              std::cout << "no even number\n";
      }
  }
  ```
- answer: Return `std::optional<int>`: `return x;` when found, `return std::nullopt;` (or `{}`) otherwise; the caller tests the optional before dereferencing, so a found `0` and "not found" are different states [S027].
- hint: An `optional` is falsy when empty — test it in an `if` with an initializer.
- grading: 1 = returns `std::optional<int>`, tests before `*`/uses `value()`, correct output; 0.5 = correct output but keeps a sentinel or an out-parameter/`bool` pair, or dereferences without testing in some path; 0 = wrong output or doesn't compile.

### L11-Q4
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: `double average(std::span<const int> v)` documents the precondition "v is not empty". A caller passing an empty span is a programming bug. According to the Microsoft guidance used in this lesson, what is the most appropriate check inside `average`?
- options: A) `assert(!v.empty());` B) `throw std::invalid_argument("empty");` and let callers catch it C) Return `-1.0` as an error marker D) Set a global `last_error` and return 0
- answer: A
- grading: 1 for A — assertions are for conditions that must always hold in a correct program (bugs); exceptions are for errors that can occur in correct code [S005]. B is the "exceptions for bugs" misconception (defensible only if the team's policy treats precondition violations as runtime errors — give 0.5 if the student explicitly argues that); C/D are C-style codes that can be ignored [S005].

### L11-Q5
- subtopic: ST13
- type: explain
- difficulty: 3
- question: Choose and justify an error-handling policy for each case. (a) A desktop application's "open project" feature: the failure (file missing, corrupt XML) is detected several layers below the UI that reports it. (b) A function `lookup(id)` in a firmware image built with exceptions disabled, called thousands of times per second, where "id not present" is common. Use at least two criteria from the lesson for each case and acknowledge the opposing view at least once.
- answer: (a) Exceptions fit well: the failure is not routine, detection and handling are far apart, and exceptions travel there without every layer forwarding codes, while RAII cleans up the half-built objects during unwinding; they can't be silently ignored [S005, S001 E.2/E.6]. A value-based design (`expected` passed up each layer) is possible but adds plumbing in every layer [S014]. (b) Value-based: exceptions are disabled, so E.25–E.28 apply (error codes used systematically, fail-fast for unrecoverable cases) [S001]; "not present" is an expected, frequent outcome, and exceptions must not be used for normal control flow (E.3) [S001]; return `std::optional<Value>` (or `expected`/an error code when the reason matters) [S027, S014]. Opposing view: Microsoft recommends exceptions in most scenarios and notes the non-throwing path is near-zero cost [S005] — but here the build forbids them and the "failure" is the common case. Bugs (invalid ids from logic errors) still get `assert` [S005].
- grading: 1 = a justified choice for both cases, each with ≥ 2 criteria (frequency, distance to handler, environment, C boundary, bug vs error) and at least one acknowledged counter-argument; any well-argued policy earns credit, not only the reference one; 0.5 = reasonable choices but justification thin or one-sided (e.g. "exceptions are always best" without considering the disabled build); 0 = no justification, or recommends exceptions in (b) despite exceptions being disabled.
