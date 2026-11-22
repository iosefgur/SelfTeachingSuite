# Week 2 review — smart pointers, strings, containers, algorithms, templates, polymorphism (day 14)

Covers L06–L10 (ST07–ST12) plus cumulative items on ST02, ST03 and ST06. 21 questions. Pass mark 70 %.
(ST08 has 3 questions instead of the 2 in the spec so that every subtopic reaches ≥ 10 questions course-wide.)

## Questions

### W2-Q1
- subtopic: ST07
- type: mcq
- difficulty: 1
- question: A C library returns a buffer allocated with `malloc`, which the caller must release. A C++ port writes `std::unique_ptr<char> buf(lib_read_line(f));`. What is wrong?
- options: A) Nothing — `unique_ptr` frees whatever pointer it holds B) The default deleter calls `delete` on memory from `malloc`, which is undefined behaviour; supply a deleter that calls `std::free` C) `unique_ptr` cannot hold a `char*`; use `std::string*` D) Only `std::shared_ptr` may adopt pointers from C code

### W2-Q2
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: A C program shares a document between viewers with a hand-written reference count and keeps a global "cache" pointer that must **not** keep the document alive:
  ```c
  struct doc { char title[32]; int refs; };
  struct doc* cache;                       /* dangles after the last release! */
  void doc_release(struct doc* d) { if (--d->refs == 0) { puts("Doc closed"); free(d); } }
  ```
  Rewrite it in C++: the viewers hold `std::shared_ptr<Doc>` (create it with `std::make_shared`), the cache is a `std::weak_ptr<Doc>`, and `Doc`'s destructor prints `Doc closed`. Inside a block create two viewers and the cache; print the use count, whether the cache is alive, and the title obtained through `cache.lock()`. After the block print whether the cache is alive again. No `new`/`delete`/`free`.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>
  #include <utility>

  struct Doc {
      explicit Doc(std::string t) : title{std::move(t)} {}
      ~Doc() { std::cout << "Doc closed\n"; }
      std::string title;
  };

  int main() {
      std::weak_ptr<Doc> cache;
      {
          // TODO: two viewers sharing a Doc titled "report"; point the cache at it
          // print "viewers: <use_count>", "cache alive: <0/1>", "cached title: <title>"
      }
      // TODO: print "cache alive: <0/1>"
  }
  ```

### W2-Q3
- subtopic: ST07
- type: explain
- difficulty: 3
- question: A C programmer ports a growable buffer to C++ and writes:
  ```cpp
  int* buf = new int[cap];
  if (buf == nullptr) return -1;
  // ... later, when full:
  buf = static_cast<int*>(std::realloc(buf, 2 * cap * sizeof(int)));
  // ... at the end:
  std::free(buf);
  ```
  Identify every problem (there are at least three), explain each in terms of how `new[]` differs from `malloc`, and give the idiomatic C++ replacement for the whole buffer.

### W2-Q4
- subtopic: ST08
- type: true-false
- difficulty: 1
- question: After `std::string a = "abc"; std::string b = "abc";`, the expression `a == b` compares the two strings' addresses, like comparing two `char*` in C, so it may be false.

### W2-Q5
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: cpp
- question: Port these C helpers. `backup_name` must return a `std::string` (no output buffer, no `strcpy`/`strcat`), `extension` must take and return `std::string_view` (no `strrchr`; search from the back with an index). Both parameters are `std::string_view`.
  ```c
  void make_backup_name(char* out, const char* name) { strcpy(out, name); strcat(out, ".bak"); }
  const char* extension(const char* name) {
      const char* dot = strrchr(name, '.');
      return dot ? dot + 1 : "";
  }
  ```
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <string_view>

  // TODO: std::string backup_name(std::string_view name)
  // TODO: std::string_view extension(std::string_view name)

  int main() {
      std::string file = "notes.txt";
      std::cout << backup_name(file) << '\n';
      std::cout << extension(file) << '\n';
      std::cout << extension("archive.tar.gz") << '\n';
      std::cout << '[' << extension("README") << "]\n";
  }
  ```

### W2-Q6
- subtopic: ST08
- type: mcq
- difficulty: 2
- question: `void log_c(const char* msg);` is a C function that prints a NUL-terminated string. You have `std::string_view line = "alpha beta"; std::string_view word = line.substr(0, 5);`. Which call prints exactly `alpha`?
- options: A) `log_c(word.data());` B) `log_c(std::string(word).c_str());` C) `log_c(word.c_str());` D) `log_c(&word[0]);`

### W2-Q7
- subtopic: ST09
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>

  struct Point { int x; int y; };

  int main() {
      Point p{1, 2};
      auto [a, b] = p;
      a = 10;
      auto& [c, d] = p;
      d = 20;
      std::cout << p.x << ' ' << p.y << ' ' << b + c << '\n';
  }
  ```

### W2-Q8
- subtopic: ST09
- type: mcq
- difficulty: 1
- question: You need 12 monthly totals. The count is fixed at compile time, the data should not live on the heap, and — unlike `double totals[12]` — it must not decay to a pointer when passed to a function. Which type fits?
- options: A) `std::vector<double>` B) `std::array<double, 12>` C) `std::map<int, double>` D) `std::unordered_map<int, double>`

### W2-Q9
- subtopic: ST09
- type: exercise
- difficulty: 3
- language: cpp
- question: Replace the C-style `(int* p, size_t n)` parameters with spans and finish the program: `clamp_all` must take a `std::span<int>` and clamp every element to `[lo, hi]` **in place**; `count_over` must take a `std::span<const int>`; `add` must insert into the map using `if` with an initializer and a structured binding, printing `duplicate: <key>` when the key already exists. Print the map with structured bindings.
- starter:
  ```cpp
  #include <iostream>
  #include <map>
  #include <span>
  #include <string>
  #include <vector>

  // TODO: void clamp_all(std::span<int> s, int lo, int hi)
  // TODO: int count_over(std::span<const int> s, int limit)   // elements > limit
  // TODO: void add(std::map<std::string, int>& m, const std::string& key, int value)

  int main() {
      int raw[] = {-5, 3, 12};
      std::vector<int> v{7, 20, -1, 9};
      clamp_all(raw, 0, 10);
      clamp_all(v, 0, 10);
      for (int x : raw) std::cout << x << ' ';
      std::cout << '\n';
      for (int x : v) std::cout << x << ' ';
      std::cout << '\n';
      std::map<std::string, int> over;
      add(over, "raw", count_over(raw, 5));
      add(over, "vec", count_over(v, 5));
      add(over, "raw", 0);
      // TODO: print every entry as "<key>: <value>" using structured bindings
  }
  ```

### W2-Q10
- subtopic: ST10
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  int main() {
      int hits = 0;
      std::vector<int> v{4, 9, 2, 7, 5};
      auto big = std::count_if(v.begin(), v.end(),
                               [&hits, lim = hits + 5](int x) { ++hits; return x > lim; });
      std::cout << big << ' ' << hits << '\n';
  }
  ```

### W2-Q11
- subtopic: ST10
- type: mcq
- difficulty: 1
- question: Which member declaration of class `Counter` is the **postfix** increment operator (`c++`)?
- options: A) `Counter& operator++();` B) `Counter operator++(int);` C) `Counter& operator++(Counter&);` D) Postfix `++` cannot be overloaded; only prefix can

### W2-Q12
- subtopic: ST10
- type: exercise
- difficulty: 3
- language: cpp
- question: Port this C code. Store the records in a `std::vector<Rec>` (with `std::string` names); sort them with `std::sort` and a **lambda** (score descending, then name ascending); count records with score ≥ 70 using `std::count_if` with a **function object** `AtLeast` (a struct with a `min` member and a `const` `operator()`); and find the first record below a `limit` variable with `std::find_if` and a lambda that **captures** `limit`. Print as in the expected output.
  ```c
  typedef struct { const char* name; int score; } Rec;
  static int cmp(const void* a, const void* b) {
      const Rec* x = a; const Rec* y = b;
      if (x->score != y->score) return y->score - x->score;
      return strcmp(x->name, y->name);
  }
  /* qsort(recs, 5, sizeof *recs, cmp); then two hand-written loops */
  ```
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <string>
  #include <vector>

  struct Rec { std::string name; int score; };

  // TODO: struct AtLeast

  int main() {
      std::vector<Rec> recs{{"dana", 72}, {"ali", 90}, {"bo", 72}, {"cy", 55}, {"eve", 90}};
      // TODO: sort, print "<name> <score>" per line
      // TODO: print "at least 70: <n>"
      int limit = 60;
      // TODO: print "first below <limit>: <name>"
      (void)limit;
  }
  ```

### W2-Q13
- subtopic: ST11
- type: short
- difficulty: 1
- question: Given `template <typename T> T max_of(T a, T b);`, what type does the compiler deduce for `T` in the call `max_of(2.5f, 1.5f)`?

### W2-Q14
- subtopic: ST11
- type: exercise
- difficulty: 3
- language: cpp
- question: Write a concept `Weighted` (a requires-expression: `t.weight()` on a `const T&` must be convertible to `int`) and two function templates constrained by it: `heaviest_first(std::vector<T>&)`, which sorts with `std::sort` and a lambda by `weight()` descending, and `total_weight(const std::vector<T>&)`. The given `report` and `main` must then compile and print the expected output; `report(std::vector<int>{1, 2})` must **not** compile.
- starter:
  ```cpp
  #include <algorithm>
  #include <concepts>
  #include <iostream>
  #include <vector>

  // TODO: concept Weighted, heaviest_first, total_weight

  struct Box { int kg; int weight() const { return kg; } };
  struct Crate { int units; int weight() const { return units * 2; } };

  template <Weighted T>
  void report(std::vector<T> items) {
      heaviest_first(items);
      for (const T& item : items) std::cout << item.weight() << ' ';
      std::cout << "total=" << total_weight(items) << '\n';
  }

  int main() {
      report(std::vector<Box>{{3}, {8}, {5}});
      report(std::vector<Crate>{{1}, {4}});
  }
  ```

### W2-Q15
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: What does this print?
  ```cpp
  #include <concepts>
  #include <iostream>
  #include <string>

  template <typename T> void show(T) { std::cout << "generic "; }
  template <std::integral T> void show(T) { std::cout << "integral "; }

  int main() {
      show(3);
      show(2.5);
      show('c');
      show(std::string("x"));
  }
  ```
- options: A) `integral generic integral generic` B) `integral generic generic generic` C) It does not compile: `show(3)` is ambiguous because both templates match D) `generic generic generic generic`

### W2-Q16
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: cpp
- question: A C plugin system describes codecs with an ops table: `struct codec_ops { const char* (*name)(void); int (*encode)(int); };`. Replace it with an abstract base class `Codec` (pure virtual `name()` and `encode(int)`, both `const`, and a virtual destructor) and two `final` implementations — `Doubler` (name `double`, returns `x * 2`) and `Negator` (name `negate`, returns `-x`) — using `override`. Keep the pipeline in a `std::vector<std::unique_ptr<Codec>>` (Doubler, Negator, Doubler), run the value 5 through it, and print each step.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>
  #include <vector>

  // TODO: struct Codec, struct Doubler, struct Negator

  int main() {
      std::vector<std::unique_ptr<Codec>> pipeline;
      // TODO: fill with Doubler, Negator, Doubler
      int value = 5;
      for (const auto& c : pipeline) {
          value = c->encode(value);
          std::cout << c->name() << ": " << value << '\n';
      }
  }
  ```

### W2-Q17
- subtopic: ST12
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>

  struct Base {
      virtual ~Base() = default;
      virtual int scale(int k = 2) const { return k; }
  };
  struct Twice : Base {
      int scale(int k = 10) const override { return k * 2; }
  };

  int main() {
      Twice t;
      const Base& b = t;
      Base copy = t;
      std::cout << b.scale() << ' ' << t.scale() << ' ' << copy.scale() << '\n';
  }
  ```

### W2-Q18
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: What does declaring `class RigidBody final : public Body { ... };` do?
- options: A) Nothing for the compiler — `final` is documentation only B) No class may derive from `RigidBody`, so a compiler may call its virtual functions directly (devirtualize) when it knows the object is a `RigidBody` C) It makes all of `RigidBody`'s member functions non-virtual and removes the vtable pointer D) It forbids copying `RigidBody` objects

### W2-Q19
- subtopic: ST02
- type: true-false
- difficulty: 1
- question: `auto` gives dynamic typing: after `auto n = 1; n = 2.5;` the variable `n` holds the `double` value 2.5.

### W2-Q20
- subtopic: ST03
- type: explain
- difficulty: 2
- question: This does not compile:
  ```cpp
  class Inventory {
  public:
      int count() { return n_; }
  private:
      int n_ = 0;
  };
  void print(const Inventory& inv) { std::cout << inv.count(); }
  ```
  Explain why, give the fix, and explain why the fix is right rather than changing `print` to take `Inventory&` (relate it to how C programmers usually treat `const`).

### W2-Q21
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: `struct Track { std::string title; std::vector<int> samples; std::unique_ptr<int> cache; };` declares no special members. Given `Track a;`, which statements compile?
- options: A) Both `Track b = a;` and `Track c = std::move(a);` B) Only `Track c = std::move(a);` C) Only `Track b = a;` D) Neither — a class with a `unique_ptr` member must write its own copy and move operations

## Answer Key

### W2-Q1
- answer: B
- grading: 1 = B. The default deleter uses `delete`; memory from `malloc` must go back to `free`, so use a deleter type such as `struct FreeDeleter { void operator()(void* p) const { std::free(p); } };` [S007]. A is the misconception "the default deleter is fine for malloc'd memory"; C and D are false.

### W2-Q2
- expected:
  ```
  viewers: 2
  cache alive: 1
  cached title: report
  Doc closed
  cache alive: 0
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>
  #include <utility>

  struct Doc {
      explicit Doc(std::string t) : title{std::move(t)} {}
      ~Doc() { std::cout << "Doc closed\n"; }
      std::string title;
  };

  int main() {
      std::weak_ptr<Doc> cache;
      {
          auto viewer1 = std::make_shared<Doc>("report");
          auto viewer2 = viewer1;                 // shared ownership: count 2
          cache = viewer1;                        // observes, does not own
          std::cout << "viewers: " << viewer1.use_count() << '\n';
          std::cout << "cache alive: " << !cache.expired() << '\n';
          if (auto doc = cache.lock()) std::cout << "cached title: " << doc->title << '\n';
      }                                           // last owner gone: Doc destroyed
      std::cout << "cache alive: " << !cache.expired() << '\n';
  }
  ```
- answer: `shared_ptr` replaces the manual `refs` counter and frees the `Doc` when the last owner disappears; `weak_ptr` observes without owning, so the cache never dangles — `expired()`/`lock()` tell you whether the object still exists [S007, S001 R.24].
- grading: 1 = `make_shared`, `weak_ptr` cache, `lock()` used, no manual memory management, output matches; 0.5 = output matches but cache is a `shared_ptr` (keeps the doc alive — then output differs) or uses raw `new`; 0 = doesn't compile / wrong output.

### W2-Q3
- answer: (1) `new` never returns null on failure — it throws `std::bad_alloc`, so the `nullptr` check is dead code [S002]. (2) `realloc` must never be used on memory from `new[]`: `new`/`new[]` and `malloc`/`realloc`/`free` are different allocators, and `realloc` also knows nothing about constructors [S002]. (3) `std::free` on `new[]` memory mixes allocators — UB; `new[]` must be released with `delete[]` (and never `delete`) [S002, S001 ES.61]. (Also: the raw owning pointer leaks on any early return or exception.) Replacement: `std::vector<int> buf(cap);` — it grows with `push_back`/`resize`, frees itself, and offers `data()`/`size()` for C APIs [S004, S001 R.10/R.11].
- grading: 1 = all three (null check pointless, realloc on new[] forbidden, free vs delete[] mismatch) + `std::vector` (or `unique_ptr<int[]>` with explicit regrowth) as replacement; 0.5 = two problems + replacement, or three problems without replacement; 0 = treats `new` like `malloc`.

### W2-Q4
- answer: False
- grading: 1 = False — `std::string` is a value type; `==` compares the characters [S004]. 0 = True (the C `char*` habit).

### W2-Q5
- expected:
  ```
  notes.txt.bak
  txt
  gz
  []
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <string_view>

  std::string backup_name(std::string_view name) {
      std::string result{name};
      result += ".bak";
      return result;
  }

  std::string_view extension(std::string_view name) {
      for (std::size_t i = name.size(); i > 0; --i) {
          if (name[i - 1] == '.') return name.substr(i);
      }
      return {};
  }

  int main() {
      std::string file = "notes.txt";
      std::cout << backup_name(file) << '\n';
      std::cout << extension(file) << '\n';
      std::cout << extension("archive.tar.gz") << '\n';
      std::cout << '[' << extension("README") << "]\n";
  }
  ```
- answer: `std::string` owns and grows its characters, so no buffer size has to be guessed [S004]; `std::string_view` is a cheap (pointer, length) parameter that accepts both `std::string` and literals without copying [S008]. Returning a view from `extension` is fine only because it views the caller's argument — calling it on a temporary `std::string` and keeping the result would dangle [S008].
- grading: 1 = string return, string_view params, index search, no C string functions, output matches; 0.5 = output matches but keeps a fixed `char` buffer or `strcpy`/`strrchr`; 0 = returns a view of a local string (dangling) or wrong output.

### W2-Q6
- answer: B
- grading: 1 = B — a `string_view` is not NUL-terminated; build a `std::string` (which is) and pass its `c_str()`; the temporary lives until the end of the full-expression, i.e. through the call [S008, S004]. A and D pass a pointer into `"alpha beta"`, so `log_c` prints `alpha beta` (misconception "`data()` is a C string"); C does not compile — `string_view` has no `c_str()`.

### W2-Q7
- answer: 1 20 3
- accept: 1 20 3
- grading: 1 = `1 20 3`. `auto [a, b] = p;` binds to a hidden *copy* of `p`, so `a = 10` leaves `p.x` = 1; `auto& [c, d] = p;` refers to `p` itself, so `d = 20` sets `p.y`; `b + c` = 2 + 1 = 3 [S016]. 0 = `10 20 …` (thinks `auto [a,b]` binds references).

### W2-Q8
- answer: B
- grading: 1 = B — `std::array<T, N>` has a compile-time size, stores its elements in place and does not decay to a pointer [S004, S008]. A works but allocates on the heap and has a run-time size; C/D are associative containers, not a fixed sequence.

### W2-Q9
- expected:
  ```
  0 3 10
  7 10 0 9
  duplicate: raw
  raw: 1
  vec: 3
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <map>
  #include <span>
  #include <string>
  #include <vector>

  void clamp_all(std::span<int> s, int lo, int hi) {
      for (int& x : s) {
          if (x < lo) x = lo;
          else if (x > hi) x = hi;
      }
  }

  int count_over(std::span<const int> s, int limit) {
      int n = 0;
      for (int x : s)
          if (x > limit) ++n;
      return n;
  }

  void add(std::map<std::string, int>& m, const std::string& key, int value) {
      if (auto [it, inserted] = m.insert({key, value}); !inserted)
          std::cout << "duplicate: " << it->first << '\n';
  }

  int main() {
      int raw[] = {-5, 3, 12};
      std::vector<int> v{7, 20, -1, 9};
      clamp_all(raw, 0, 10);
      clamp_all(v, 0, 10);
      for (int x : raw) std::cout << x << ' ';
      std::cout << '\n';
      for (int x : v) std::cout << x << ' ';
      std::cout << '\n';
      std::map<std::string, int> over;
      add(over, "raw", count_over(raw, 5));
      add(over, "vec", count_over(v, 5));
      add(over, "raw", 0);
      for (const auto& [key, n] : over) std::cout << key << ": " << n << '\n';
  }
  ```
- answer: `std::span<int>` (modifiable) and `std::span<const int>` (read-only) carry pointer and size together and accept C arrays, `std::vector` and `std::array` alike (P.6) [S001, S008]; `insert` returns `(iterator, bool)`, which the `if`-initializer unpacks and scopes [S016]; the map prints in key order [S004].
- grading: 1 = both span types used correctly (mutable vs const), if-init + structured binding in `add`, structured bindings in the print loop, output matches; 0.5 = output matches but keeps `(int*, size_t)` or uses `it->second`-style access throughout; 0 = wrong output / doesn't compile.

### W2-Q10
- answer: 2 5
- accept: 2 5
- grading: 1 = `2 5`. The init-capture `lim = hits + 5` is evaluated once when the lambda is created (lim = 5); `hits` is captured by reference and incremented on each of the 5 calls; values > 5 are 9 and 7 [S009, S004]. 0.5 = `2 0` (right count, thinks `hits` is a copy); 0 = otherwise.

### W2-Q11
- answer: B
- grading: 1 = B — postfix takes a dummy `int` parameter and returns the old value by value; prefix (A) returns `*this` by reference, so postfix usually costs an extra copy [S009]. C and D are false.

### W2-Q12
- expected:
  ```
  ali 90
  eve 90
  bo 72
  dana 72
  cy 55
  at least 70: 4
  first below 60: cy
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <string>
  #include <vector>

  struct Rec { std::string name; int score; };

  struct AtLeast {
      int min;
      bool operator()(const Rec& r) const { return r.score >= min; }
  };

  int main() {
      std::vector<Rec> recs{{"dana", 72}, {"ali", 90}, {"bo", 72}, {"cy", 55}, {"eve", 90}};
      std::sort(recs.begin(), recs.end(), [](const Rec& a, const Rec& b) {
          if (a.score != b.score) return a.score > b.score;
          return a.name < b.name;
      });
      for (const auto& r : recs) std::cout << r.name << ' ' << r.score << '\n';
      std::cout << "at least 70: " << std::count_if(recs.begin(), recs.end(), AtLeast{70}) << '\n';
      int limit = 60;
      auto it = std::find_if(recs.begin(), recs.end(),
                             [limit](const Rec& r) { return r.score < limit; });
      if (it != recs.end()) std::cout << "first below " << limit << ": " << it->name << '\n';
  }
  ```
- answer: A typed comparator lambda replaces the `void*` callback (no casts, no subtraction overflow, inlinable) [S009, S010]; `AtLeast` is a function object — a struct with `operator()`, exactly what a lambda generates for you [S009]; `find_if` with a capturing lambda replaces the search loop [S004].
- grading: 1 = `std::sort` + lambda with correct tie-break, `AtLeast` with `const operator()`, capturing lambda in `find_if`, output matches; 0.5 = output matches but `AtLeast` is a lambda/plain function or `qsort` kept; 0 = wrong order / doesn't compile.

### W2-Q13
- answer: float
- accept: float | T = float
- grading: 1 = `float` — both arguments are `float`, so `T` is deduced as `float` and `max_of<float>` is instantiated [S023]. 0 = double.

### W2-Q14
- expected:
  ```
  8 5 3 total=16
  8 2 total=10
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <concepts>
  #include <iostream>
  #include <vector>

  template <typename T>
  concept Weighted = requires(const T& t) {
      { t.weight() } -> std::convertible_to<int>;
  };

  template <Weighted T>
  void heaviest_first(std::vector<T>& items) {
      std::sort(items.begin(), items.end(),
                [](const T& a, const T& b) { return a.weight() > b.weight(); });
  }

  template <Weighted T>
  int total_weight(const std::vector<T>& items) {
      int sum = 0;
      for (const T& item : items) sum += item.weight();
      return sum;
  }

  struct Box { int kg; int weight() const { return kg; } };
  struct Crate { int units; int weight() const { return units * 2; } };

  template <Weighted T>
  void report(std::vector<T> items) {
      heaviest_first(items);
      for (const T& item : items) std::cout << item.weight() << ' ';
      std::cout << "total=" << total_weight(items) << '\n';
  }

  int main() {
      report(std::vector<Box>{{3}, {8}, {5}});
      report(std::vector<Crate>{{1}, {4}});
      // report(std::vector<int>{1, 2});   // error: int does not satisfy Weighted
  }
  ```
- answer: A requires-expression names the requirement; the compiler checks it at the call site, at compile time only, and rejects `int` with a message naming `Weighted` [S010]. One instantiation is generated per distinct `T` (here `Box` and `Crate`) [S023].
- grading: 1 = correct concept with requires-expression, both templates constrained, lambda comparator, output matches; 0.5 = output matches but unconstrained templates (`typename T` only) or `std::function`/function pointer instead of a lambda; 0 = doesn't compile / wrong output.

### W2-Q15
- answer: A
- grading: 1 = A. For `int` and `char` (both integral) both templates are viable and the more constrained one wins; for `double` and `std::string` only the unconstrained one is viable [S010]. C is the misconception that two matching templates are always ambiguous; B forgets that `char` is an integral type.

### W2-Q16
- expected:
  ```
  double: 10
  negate: -10
  double: -20
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>
  #include <vector>

  struct Codec {
      virtual ~Codec() = default;
      virtual std::string name() const = 0;
      virtual int encode(int x) const = 0;
  };

  struct Doubler final : Codec {
      std::string name() const override { return "double"; }
      int encode(int x) const override { return x * 2; }
  };

  struct Negator final : Codec {
      std::string name() const override { return "negate"; }
      int encode(int x) const override { return -x; }
  };

  int main() {
      std::vector<std::unique_ptr<Codec>> pipeline;
      pipeline.push_back(std::make_unique<Doubler>());
      pipeline.push_back(std::make_unique<Negator>());
      pipeline.push_back(std::make_unique<Doubler>());
      int value = 5;
      for (const auto& c : pipeline) {
          value = c->encode(value);
          std::cout << c->name() << ": " << value << '\n';
      }
  }
  ```
- answer: Each object gets one hidden vtable pointer to a per-class table instead of per-object function pointers [S028]; a pure virtual function makes a missing implementation a compile error (the C table's NULL entry fails at run time) [S028, S002]; `override` catches signature mismatches [S001 C.128]; the virtual destructor makes deletion through `unique_ptr<Codec>` correct [S001 C.35].
- grading: 1 = abstract base with pure virtuals + virtual dtor, `override` (and `final`), `unique_ptr` vector, output matches; 0.5 = output matches but no virtual destructor or no `override`; 0 = keeps function pointers / doesn't compile.

### W2-Q17
- answer: 4 20 2
- accept: 4 20 2
- grading: 1 = `4 20 2`. Through `const Base&` the call dispatches to `Twice::scale` but uses `Base`'s default argument 2 (defaults come from the static type) → 4 [S021]; `t.scale()` uses `Twice`'s default 10 → 20; `copy` is a sliced `Base`, so `Base::scale(2)` → 2 [S001 ES.63]. 0.5 = one of the three wrong; 0 = otherwise.

### W2-Q18
- answer: B
- grading: 1 = B — `final` forbids further derivation (or overriding), and when the dynamic type is provably a `final` class the compiler *may* devirtualize and inline [S029]. A is the misconception "`final` is only documentation"; C and D are false.

### W2-Q19
- answer: False
- grading: 1 = False. `auto` deduces the type once, at compile time, from the initializer: `n` is an `int`, so `n = 2.5` stores 2 (a narrowing assignment) [S004]. 0 = True.

### W2-Q20
- answer: `inv` is a reference to `const`, so only `const` member functions can be called on it; `count()` is not marked `const`, so the compiler must assume it may modify the object [S001 Con.2]. Fix: `int count() const { return n_; }`. Changing `print` to `Inventory&` would make the interface lie (it claims to modify its argument), prevent calling it with `const` objects or temporaries, and throw away the compiler's check; Con.3 says to pass by `const&` unless the function modifies [S001]. C programmers often omit `const`; in C++ it is part of the interface and of overloading, so a missing `const` on a member function spreads to every caller [S001].
- grading: 1 = reason (non-const member on const object) + `const` member fix + why not drop const from `print`; 0.5 = correct fix with a vague reason; 0 = suggests `const_cast` or `Inventory&`.

### W2-Q21
- answer: B
- grading: 1 = B — rule of zero: the implicit members do whatever the members can do. `std::string` and `std::vector` are copyable and movable, `std::unique_ptr` is move-only, so `Track`'s implicit copy constructor is deleted while the implicit move constructor works [S006, S007]. A ignores that `unique_ptr` can't be copied; D is the misconception that a smart-pointer member needs hand-written special members.
