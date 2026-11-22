---
id: L07
title: "Strings, containers & span"
subtopics: [ST08, ST09]
minutes: 45
prerequisites: [L02, L04, L06]
---
## Objectives
By the end you can:
- **replace** `char*`/`strcpy`/`strcat` code with `std::string`, and **pass** a C string to a C API with `c_str()` (ST08);
- **use** `std::string_view` for read-only text parameters and **identify** dangling views and non-NUL-terminated `data()` (ST08);
- **choose** a container (`vector`, `array`, `map`, `unordered_map`) and **pass** contiguous data as `std::span` or `data()`/`size()` (ST09);
- **predict** pointer/iterator invalidation after `push_back` and relate it to `realloc` (ST09);
- **iterate** maps with structured bindings and **use** `if` with an initializer (ST09).

## Theory

### std::string replaces char buffers
The C way: `char buf[64]; strcpy(buf, first); strcat(buf, ", "); strcat(buf, last);` — and you, not the compiler, check that 64 is enough. `std::string` (`<string>`) owns its characters and grows as needed, which removes most C-string bugs [S004]. It is a value type: `=` copies, `==` compares contents (not addresses), `+` and `+=` concatenate, and `size()` gives the length without a `strlen` scan of your own.

```cpp
// fragment: the C code above, in C++
std::string name = first + std::string(", ") + last;   // no buffer size to guess
if (name == "Doe, Jane") { /* compares characters */ }
```

When a C function needs a `const char*`, call `s.c_str()`, which gives a NUL-terminated character pointer for C APIs [S004, S008]. Treat that pointer as *borrowed*: never `free` it, and don't keep it after the string is modified or destroyed [unsourced].

`std::string` is also a contiguous container (like `vector`), so it interoperates with C through its data pointer [S008]. This lesson keeps to this core API; the rest of the class is in any reference.

▶ Check: L07-Q1

### string_view: a non-owning (pointer, length)
A function that only *reads* text has a dilemma in C++: `const char*` loses the length and needs `c_str()` for every `std::string` argument, while `const std::string&` needs an actual `std::string` object to bind to. C++17's `std::string_view` (`<string_view>`) is the answer: conceptually a `const char*` plus a size, which never allocates or copies [S008]. It is the recommended type for read-only string parameters [S004]; it is cheap to copy, so pass it by value [S008].

Two consequences of "pointer + length":

1. **Not NUL-terminated.** A view of part of a string (for example after `substr`) has no `'\0'` at its end, so `data()` must not be passed to a C function that expects a C string [S008].
2. **No ownership.** The view does not keep the characters alive — exactly like a `const char*` into a buffer someone else frees [S008]. `std::string_view good{"a literal"};` is fine (literals live for the whole program), but `std::string_view bad{std::string("tmp")};` dangles once the temporary string dies at the end of the statement [S008]. Binding a view to a temporary does **not** extend the temporary's lifetime the way a `const std::string&` would [S011].

▶ Check: L07-Q2, L07-Q3

### Containers: vector first
The C way to hold "some number of things" is a fixed array or a `malloc`/`realloc` buffer plus a count. Microsoft's guide says plainly: stop using C-style arrays; use `std::vector`, and when a legacy C API needs the data, pass `v.data(), v.size()` [S004]. `vector` stores its elements contiguously and manages growth, copy and cleanup.

A short decision guide [S004, S008]:
- **`std::vector<T>`** — the default sequence; contiguous; C-compatible via `data()`.
- **`std::array<T, N>`** — size fixed at compile time, stored in place (no heap) — the replacement for `T arr[N]` that doesn't decay to a pointer.
- **`std::map<K, V>`** — sorted by key, O(log n) operations; S004 recommends it as the default associative container.
- **`std::unordered_map<K, V>`** — hashed; O(1) on *average* but O(n) worst case, and no ordering; use it when profiling shows lookups matter [S008, S004].

Containers are not "thread-safe" in general: concurrent `const` use of one container, or modification of *different* elements, is allowed, but anything that may invalidate iterators must not run concurrently with other use [S008].

▶ Check: L07-Q4

### Invalidation = realloc in disguise
In C you know this bug: `int *first = buf; buf = realloc(buf, 2 * cap * sizeof *buf);` — `first` may now point into freed memory. `std::vector` does the same thing internally. When a `push_back` exceeds the current capacity, the vector allocates a bigger block, moves the elements and frees the old block; **all** pointers, references and iterators into it are then invalid. Even without reallocation, an insertion invalidates those at or after the insertion point, and `end()` is always invalidated by a modification [S008].

```cpp
// fragment: dangling pointer into a vector (Core Guidelines ES.65)
std::vector<int> v{1, 2, 3};
int* first = &v[0];
v.push_back(4);       // may reallocate
// *first             // UB if it did: first points into the freed old block
```

Using a pointer that may have been invalidated is undefined behaviour (ES.65) [S001, S008]. Safer habits: keep an **index** instead of a pointer, or re-acquire the pointer after modifying. Node-based containers behave differently: inserting into a `std::list`, `std::map` or `std::set` never invalidates existing iterators [S008].

▶ Check: L07-Q5

### span: pointer + count done right
C passes arrays as `(const int* p, size_t n)` and hopes the two stay in sync. Core Guidelines P.6: if you pass a pointer, pass the element count with it [S001]. C++20's `std::span<T>` (`<span>`) bundles them: a non-owning view over contiguous elements — the type-safe replacement for `(T* p, size_t n)` parameters [S008, S001].

```cpp
// fragment
int sum(std::span<const int> s);       // read-only view of any contiguous ints
std::vector<int> v{1, 2, 3};
std::array<int, 2> a{4, 5};
int c_arr[] = {6, 7};
sum(v); sum(a); sum(c_arr);            // all convert implicitly; size travels along
```

`std::span<const int>` means "I only read"; `std::span<int>` lets the function modify the elements in place. Like `string_view`, a span owns nothing, so it must not outlive the data it views [S008]. Use it for function parameters, not for storing data. (C++20 also has a *ranges* library that builds on the same idea; it is outside this course.)

▶ Check: L07-Q6

### Structured bindings & if-with-initializer
Iterating a `std::map` yields key/value pairs; writing `it->first`/`it->second` everywhere is noise. C++17 **structured bindings** give the parts names: `for (const auto& [name, age] : ages)` [S016]. They work for arrays, tuple-like types (`pair`, `tuple`) and plain structs with public members [S016].

Watch the qualifier: `auto [a, b] = s;` first **copies** `s` into a hidden object and binds the names to that copy; write `auto& [a, b] = s;` (or `const auto&`) to refer to `s` itself [S016].

C++17 also allows an initializer inside `if`, which keeps helper variables scoped to the test [S016]:

```cpp
// fragment
if (auto [it, inserted] = names.insert("Ann"); inserted) {
    // new element; it points to it
}   // it and inserted are out of scope here
```

▶ Check: L07-Q6

## Worked examples

### 1. std::string instead of strcpy/strcat
```cpp
#include <cstring>
#include <iostream>
#include <string>

int main() {
    std::string hello = "hello";
    std::string s = hello + ", " + "world";      // C: strcpy + strcat into a fixed buffer
    std::cout << s << " (" << s.size() << ")\n";
    if (s == "hello, world")                     // compares characters, not pointers
        std::cout << "equal\n";
    std::cout << std::strlen(s.c_str()) << '\n'; // handing a C string to a C API
}
```
Output:
```
hello, world (12)
equal
12
```

### 2. string_view parameters
```cpp
#include <iostream>
#include <string>
#include <string_view>

// read-only parameter: accepts literals and std::string without copying
std::string_view first_word(std::string_view s) {
    const auto pos = s.find(' ');
    return pos == std::string_view::npos ? s : s.substr(0, pos);
}

int main() {
    std::cout << "first word: " << first_word("hello there") << '\n';
    const std::string text = "alpha beta gamma";
    std::cout << "first word: " << first_word(text) << '\n';
    // Dangling (do NOT do this): the temporary std::string dies at the end of the line,
    // leaving the view pointing at freed memory:
    //   std::string_view w = first_word(std::string("temp text"));
}
```
Output:
```
first word: hello
first word: alpha
```
The returned views point into the literal and into `text`, both alive while printed. Note the returned view is not NUL-terminated (`"alpha"` is followed by `" beta gamma"`), so `w.data()` would not be a C string for `"alpha"` [S008].

### 3. vector, span, map and set
```cpp
#include <cstddef>
#include <iostream>
#include <map>
#include <set>
#include <span>
#include <string>
#include <vector>

int sum_c(const int* p, std::size_t n) {          // C-style interface
    int s = 0;
    for (std::size_t i = 0; i < n; ++i) s += p[i];
    return s;
}

int sum_span(std::span<const int> s) {            // C++20: pointer + count in one object
    int total = 0;
    for (int x : s) total += x;
    return total;
}

int main() {
    std::vector<int> v{1, 2, 3, 4, 5};
    std::cout << "sum=" << sum_c(v.data(), v.size())
              << " span_sum=" << sum_span(v) << '\n';

    std::map<std::string, int> ages{{"bob", 27}, {"ann", 31}};
    for (const auto& [name, age] : ages)           // sorted by key
        std::cout << name << ' ' << age << '\n';

    std::set<int> s{1, 2, 3};
    if (auto [it, ok] = s.insert(2); ok) {
        std::cout << "inserted: " << *it << '\n';
    } else {
        std::cout << "inserted: " << ok << '\n';  // 2 was already there
    }
}
```
Output:
```
sum=15 span_sum=15
ann 31
bob 27
inserted: 0
```

## Common misconceptions
- **"`string_view::data()` is a C string."** It may not be NUL-terminated [S008].
- **"A `string_view` keeps its string alive."** It doesn't; a view of a temporary dangles [S008, S011].
- **"Pointers into a vector stay valid after `push_back`."** Not if capacity changes — it is `realloc` [S008].
- **"`unordered_map` is always O(1)."** Average O(1), worst case O(n) [S008].
- **"STL containers are thread-safe."** Only the limited guarantees above [S008].
- **"Raw arrays are faster than vector."** The guidance is to stop using C arrays and pass `data()` to legacy APIs [S004].
- **"`auto [a, b] = s;` binds references to `s`'s members."** It binds to a copy unless you write `auto&` [S016].

## Summary
- `std::string` owns and grows its text; `+`, `==`, `size()` replace `strcat`/`strcmp`/`strlen`, and `c_str()` lends a C string to C APIs [S004, S008].
- `std::string_view` is a non-owning (pointer, length) for read-only parameters — not NUL-terminated and never keeps text alive [S008, S011].
- Default to `std::vector` (C APIs get `data()`, `size()`), `std::array` for fixed sizes, `std::map` by default and `unordered_map` as an optimisation [S004, S008].
- Insertion can reallocate a vector and invalidate every pointer/iterator into it — keep indices instead [S008, S001].
- `std::span` replaces `(T* p, size_t n)` parameters; structured bindings and if-with-initializer tidy map/set code [S001, S008, S016].

## Check questions

### L07-Q1
- subtopic: ST08
- type: short
- difficulty: 1
- question: You have `std::string path` and must call the C function `int open_cfg(const char* p);`. Which `std::string` member function do you call to get a NUL-terminated `const char*`?
- answer: `c_str()` — e.g. `open_cfg(path.c_str());` [S004, S008]
- accept: c_str | c_str() | .c_str() | path.c_str() | c_str ()
- grading: 1 = c_str(); 0 = anything that casts the string or uses `&path` (not a C string).

### L07-Q2
- subtopic: ST08
- type: true-false
- difficulty: 2
- question: `std::string_view sv = std::string("temporary");` followed by `std::cout << sv;` on the next line is fine, because constructing a `string_view` copies the characters it refers to.
- answer: False
- grading: 1 = False. A `string_view` never copies or owns; the temporary `std::string` is destroyed at the end of the full-expression and `sv` dangles (UB) [S008, S011].

### L07-Q3
- subtopic: ST08
- type: short
- difficulty: 2
- question: What does this print? (Hint: think about what lies in memory after the five viewed characters.)
  ```cpp
  std::string_view w = std::string_view("hello world").substr(0, 5);
  std::cout << w.size() << ' ';
  std::printf("%s\n", w.data());
  ```
- answer: `5 hello world` — the view has size 5, but `data()` points into the literal and is not NUL-terminated after `"hello"`; `printf("%s")` keeps reading until the literal's `'\0'` [S008].
- accept: 5 hello world
- grading: 1 = `5 hello world` with the NUL-termination reason; 0 = `5 hello` (the "`data()` is a C string" misconception).

### L07-Q4
- subtopic: ST09
- type: mcq
- difficulty: 1
- question: You need a word → count table and must print the words in alphabetical order at the end. Which container fits best with no extra sorting step?
- options: A) `std::unordered_map<std::string, int>` B) `std::map<std::string, int>` C) `std::vector<int>` D) `std::array<std::string, 100>`
- answer: B
- grading: 1 = B. `std::map` keeps keys sorted, so iteration is alphabetical [S008, S004]. A has no order; C/D are not key → value containers.

### L07-Q5
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: What can you say about this code?
  ```cpp
  std::vector<int> v{10, 20, 30};
  int* p = &v[1];
  v.push_back(40);
  std::cout << *p;
  ```
- options: A) It always prints 20: elements of a vector never move B) It prints 20 only if `push_back` did not reallocate; if it did, `p` dangles and reading `*p` is UB — like keeping a pointer across `realloc` C) It always prints 40, because `p` now points to the new last element D) It does not compile: you cannot take the address of a vector element
- answer: B
- grading: 1 = B. Insertion that changes capacity invalidates all pointers/references/iterators (ES.65) [S008, S001]. A is the "pointers stay valid after push_back" misconception. Since the outcome depends on capacity, the correct program does not rely on it at all — keep the index 1 instead.

### L07-Q6
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `long total(std::span<const int> s)` that adds up the elements, and call it with a `std::vector<int>{3, 4, 5}` and a `std::array<int, 2>{10, 20}`. Then print every entry of `std::map<std::string, int> stock{{"pear", 5}, {"apple", 3}}` as `name: qty` using a range-for with **structured bindings**.
- starter:
  ```cpp
  #include <array>
  #include <iostream>
  #include <map>
  #include <span>
  #include <string>
  #include <vector>

  // long total(std::span<const int> s) { ... }

  int main() {
      std::vector<int> v{3, 4, 5};
      std::array<int, 2> a{10, 20};
      std::map<std::string, int> stock{{"pear", 5}, {"apple", 3}};
      // print total(v), total(a), then the map entries
  }
  ```
- expected:
  ```
  12
  30
  apple: 3
  pear: 5
  ```
- solution:
  ```cpp
  #include <array>
  #include <iostream>
  #include <map>
  #include <span>
  #include <string>
  #include <vector>

  long total(std::span<const int> s) {
      long sum = 0;
      for (int x : s) sum += x;
      return sum;
  }

  int main() {
      std::vector<int> v{3, 4, 5};
      std::array<int, 2> a{10, 20};
      std::map<std::string, int> stock{{"pear", 5}, {"apple", 3}};
      std::cout << total(v) << '\n';
      std::cout << total(a) << '\n';
      for (const auto& [name, qty] : stock)
          std::cout << name << ": " << qty << '\n';
  }
  ```
- answer: A `std::span<const int>` parameter accepts both containers without a separate size argument (P.6) [S001, S008]; `for (const auto& [name, qty] : stock)` names the pair's parts without copying [S016]; the map prints in key order.
- grading: 1 = span parameter, structured bindings with `const auto&`, correct output; 0.5 = correct output but `(const int*, size_t)` parameter or `it->first/second`, or bindings by value (`auto [..]`, copies each pair); 0 = wrong output or doesn't compile.
