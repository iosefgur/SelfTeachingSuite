# Final exam — C++ for C programmers (day 21)

Covers L01–L14 (ST01–ST17). 35 questions: every subtopic 2 questions, ST07 3. Difficulty 10 × d1, 18 × d2, 7 × d3.
5 code exercises, 14 mcq. Pass mark 70 %.

## Questions

### F-Q1
- subtopic: ST01
- type: mcq
- difficulty: 2
- question: A header contains `inline int clamp_pct(int v) { return v < 0 ? 0 : (v > 100 ? 100 : v); }` and is included by three source files of one program. Which statement is correct?
- options: A) In C++ this is fine — the inline function may be defined in every translation unit and is still one function; in C (C99 inline rules) one translation unit must additionally provide an `extern` declaration so that an out-of-line definition is emitted B) In C++ it is a multiple-definition link error, like any function defined in a header C) C and C++ handle this identically, so the header needs no change in either language D) C++ requires `static inline` for every function defined in a header

### F-Q2
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: Like old C, C++ lets you call a function that has not been declared yet; the compiler assumes it returns `int`.

### F-Q3
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: A header declares, in the same scope, `enum Color { Red, Green };` and `enum Alert { Red, Yellow };`. What happens?
- options: A) It compiles; the clash is reported only where `Red` is used B) Compile error: both plain enums put `Red` into the enclosing scope, so it is declared twice; `enum class` fixes it because enumerators are scoped (`Color::Red`, `Alert::Red`) C) It compiles; `Alert`'s `Red` silently hides `Color`'s D) Compile error; fix it with `#undef Red`

### F-Q4
- subtopic: ST02
- type: true-false
- difficulty: 2
- question: This function compiles, because range-based `for` works on C arrays: `int total(const int a[]) { int s = 0; for (int x : a) s += x; return s; }`

### F-Q5
- subtopic: ST03
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>

  int main() {
      int x = 5;
      const int& cr = x;
      x = 8;
      int* const p = &x;
      *p += 1;
      std::cout << cr << '\n';
  }
  ```

### F-Q6
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: `void render(const Scene& scene, ??? overrides);` — `overrides` is read-only, **optional** (many callers have none), and `render` does not take ownership. Following the Core Guidelines, which type fits `???`?
- options: A) `const Overrides&` B) `const Overrides*` C) `Overrides&&` D) `std::unique_ptr<Overrides>`

### F-Q7
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: Given `void plot(int x, int y = 0, int z = 0);`, which call is ill-formed?
- options: A) `plot(1);` B) `plot(1, 2);` C) `plot(1, , 3);` D) `plot(1, 2, 3);`

### F-Q8
- subtopic: ST04
- type: explain
- difficulty: 2
- question: In C your library prefixes everything (`geo_distance`, `geo_area`) and its header is self-contained. In the C++ port, `geo.h` declares `namespace geo { double distance(Point, Point); }` and, "for convenience", also contains `using namespace std;` at global scope. Explain what problem the namespace solves compared with prefixes, why the `using namespace std;` line is harmful in a header specifically, and what to write instead.

### F-Q9
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: cpp
- question: This C code tracks an indentation level and must restore it on every exit path — and forgets to on one path in future edits all the time:
  ```c
  int depth = 0;
  void walk(int n) {
      depth++;
      log_line("level n");
      if (n == 2) { depth--; return; }    /* easy to forget */
      walk(n + 1);
      log_line("back at n");
      depth--;
  }
  ```
  Write an RAII class `Indent` (constructor increments `depth`, destructor decrements it, copying disabled) and rewrite `walk` so it contains **no** manual `depth++`/`depth--`. `log_line` prints two spaces per level before the text.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>

  int depth = 0;

  void log_line(const std::string& text) {
      std::cout << std::string(static_cast<std::size_t>(depth) * 2, ' ') << text << '\n';
  }

  // TODO: class Indent

  void walk(int n) {
      // TODO: RAII version of the C function above
      (void)n;
  }

  int main() {
      log_line("start");
      walk(1);
      log_line("end");
  }
  ```

### F-Q10
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: What does `f()` print?
  ```cpp
  struct G { char c; ~G() { std::cout << c; } };

  void f() {
      G a{'a'};
      try {
          G b{'b'};
          throw 1;
      } catch (int) {
          std::cout << 'x';
      }
      G c{'c'};
  }
  ```
- options: A) `bxca` B) `xbca` C) `xbac` D) `bxac`

### F-Q11
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: What does the "rule of zero" recommend?
- options: A) Classes that don't manage a resource directly should declare none of the copy/move/destructor members and let members such as `std::string`, `std::vector` and `std::unique_ptr` do the work B) Never write any constructor C) Make zero heap allocations in constructors D) Explicitly `= default` all five special members in every class

### F-Q12
- subtopic: ST06
- type: explain
- difficulty: 3
- question: In C, `struct buffer b2 = b1;` copies a struct holding `char* data` and you simply "know" to free only one of them. In C++ you write `class Buffer { char* data_; std::size_t len_; public: explicit Buffer(std::size_t n); ~Buffer() { delete[] data_; } };` and then `Buffer b2 = b1;`. (a) Explain what happens and why it is *worse* than the C situation. (b) Describe three correct designs — deep copy (rule of three/five), move-only, and rule of zero — and (c) pick one for a network packet buffer that must never be duplicated, and one for an ordinary value type, with reasons.

### F-Q13
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: Port this C singly linked list so that the list frees itself: each `Node` owns its successor through a `std::unique_ptr<Node> next`, the list head is a `std::unique_ptr<Node>`, `push_front` uses `std::make_unique` and `std::move`, and `Node`'s destructor prints `freed <value>`. No `malloc`, `free`, `new`, `delete` and no `free_list` function.
  ```c
  struct node { int value; struct node* next; };
  void push_front(struct node** head, int v) {
      struct node* n = malloc(sizeof *n);
      n->value = v; n->next = *head; *head = n;
  }
  void free_list(struct node* h) { while (h) { struct node* nx = h->next; printf("freed %d\n", h->value); free(h); h = nx; } }
  ```
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <utility>

  // TODO: struct Node, void push_front(std::unique_ptr<Node>& head, int v)

  int main() {
      std::unique_ptr<Node> head;
      for (int v = 1; v <= 3; ++v) push_front(head, v);
      for (const Node* p = head.get(); p != nullptr; p = p->next.get()) std::cout << p->value << ' ';
      std::cout << '\n';
  }   // the whole list is freed here
  ```

### F-Q14
- subtopic: ST07
- type: true-false
- difficulty: 1
- question: `std::unique_ptr<int> p(new int[10]);` correctly releases the whole array when `p` goes out of scope.

### F-Q15
- subtopic: ST07
- type: mcq
- difficulty: 2
- question: What is wrong with this code?
  ```cpp
  Widget* raw = new Widget;
  std::shared_ptr<Widget> a(raw);
  std::shared_ptr<Widget> b(raw);
  ```
- options: A) Nothing — `a` and `b` share one reference count, which reaches 2 B) `a` and `b` get two independent control blocks; each deletes the `Widget` when its count reaches 0 → double delete (UB). Create it once with `std::make_shared` and copy the `shared_ptr` C) It does not compile: a `shared_ptr` cannot adopt a raw pointer D) It only leaks the `Widget`

### F-Q16
- subtopic: ST08
- type: short
- difficulty: 1
- question: Which C++17 standard type is the recommended parameter type for a function that only reads a string, accepts both `std::string` objects and string literals without copying, and is cheap enough to pass by value?

### F-Q17
- subtopic: ST08
- type: explain
- difficulty: 2
- question: Explain the bug, relate it to a C habit, and fix it:
  ```cpp
  struct Config { std::string_view name; };

  Config load() {
      std::string n = read_name();   // reads the name from a file
      return Config{n};
  }
  // caller: Config c = load(); std::cout << c.name;
  ```

### F-Q18
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: Thread 1 repeatedly calls `prices.find("apple")` on a `std::map<std::string, double> prices`, while thread 2 inserts new entries into the same map. There is no mutex. Which statement is correct?
- options: A) Safe, because the two threads touch different keys B) A data race (UB): an insertion modifies the container while it is being read, so both threads need synchronisation (e.g. a mutex) C) Safe, because standard containers lock internally D) Safe for `std::map`, unsafe only for `std::unordered_map`

### F-Q19
- subtopic: ST09
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <initializer_list>
  #include <iostream>
  #include <set>

  int main() {
      std::set<int> s{1, 2, 3};
      int added = 0;
      for (int x : {2, 4, 4, 5}) {
          if (auto [it, ok] = s.insert(x); ok) ++added;
      }
      std::cout << added << ' ' << s.size() << '\n';
  }
  ```

### F-Q20
- subtopic: ST10
- type: exercise
- difficulty: 3
- language: cpp
- question: Port this C code to standard algorithms and lambdas: sort the words with `std::sort` and a lambda (shorter first, equal lengths alphabetically), count words longer than `min_len` with `std::count_if` (lambda **captures** `min_len`), and find the first word starting with `letter` with `std::find_if` (lambda captures `letter`). No `qsort`, no hand-written loops for the count and the search.
  ```c
  static int cmp(const void* a, const void* b) {
      const char* x = *(const char* const*)a; const char* y = *(const char* const*)b;
      size_t lx = strlen(x), ly = strlen(y);
      if (lx != ly) return lx < ly ? -1 : 1;
      return strcmp(x, y);
  }
  /* qsort(words, n, sizeof *words, cmp); then a counting loop and a search loop */
  ```
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  int main() {
      std::vector<std::string> words{"pear", "fig", "banana", "kiwi", "apple", "date"};
      // TODO: sort; print all words on one line separated by spaces
      std::size_t min_len = 4;
      // TODO: print "longer than <min_len>: <count>"
      char letter = 'k';
      // TODO: print "first <letter>-word: <word>"
      (void)min_len;
      (void)letter;
  }
  ```

### F-Q21
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: Which statement about operator overloading is correct?
- options: A) You cannot invent new operators such as `operator**`, and overloaded `&&`/`||` lose short-circuit evaluation (both operands are always evaluated) B) An overloaded `operator&&` still evaluates its right operand only when the left one is true C) `operator<<` for printing must be a member of your class so that `std::cout << x` works D) Prefix and postfix `++` are declared with the same signature; the compiler picks one by context

### F-Q22
- subtopic: ST11
- type: explain
- difficulty: 2
- question: `template <typename T> T add(T a, T b) { return a + b; }` — the call `add(1, 2.5)` does not compile, while the C macro `#define ADD(a, b) ((a) + (b))` happily accepts `ADD(1, 2.5)`. Explain why the template call fails (think about how `T` is deduced from each argument), give two different fixes, and argue why the template's refusal is a feature rather than a weakness compared with the macro.

### F-Q23
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: `sort_items(v)` is called with a vector of a type that has no `operator<`. Compare `template <typename T> void sort_items(std::vector<T>&)` with `template <std::totally_ordered T> void sort_items(std::vector<T>&)`. Which statement is correct?
- options: A) With the concept, the call is rejected at the call site with a message naming the unsatisfied constraint; without it, the error appears deep inside the template's (or `std::sort`'s) instantiation B) With the concept, the program compiles and throws an exception at run time C) There is no difference; concepts are only documentation D) Without the concept, the program compiles and the elements stay unsorted

### F-Q24
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: cpp
- question: A `std::vector<std::unique_ptr<Shape>>` must be **deep-copied** so that the copies can be modified independently. Copying a `Shape` by value would slice it (and `Shape` is abstract anyway). Add a virtual `clone()` (Core Guidelines C.67) returning `std::unique_ptr<Shape>`, implement it in both derived classes, and write `deep_copy`. Grow every copy by 10 and print the originals and the copies.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>
  #include <vector>

  struct Shape {
      virtual ~Shape() = default;
      virtual void grow(int k) = 0;
      virtual std::string describe() const = 0;
      // TODO: clone
  protected:
      Shape() = default;
      Shape(const Shape&) = default;
      Shape& operator=(const Shape&) = default;
  };

  struct Square final : Shape {
      explicit Square(int s) : side{s} {}
      void grow(int k) override { side *= k; }
      std::string describe() const override { return "square " + std::to_string(side); }
      int side;
  };

  struct Rect final : Shape {
      Rect(int width, int height) : w{width}, h{height} {}
      void grow(int k) override { w *= k; h *= k; }
      std::string describe() const override {
          return "rect " + std::to_string(w) + "x" + std::to_string(h);
      }
      int w, h;
  };

  // TODO: std::vector<std::unique_ptr<Shape>> deep_copy(const std::vector<std::unique_ptr<Shape>>& src)

  int main() {
      std::vector<std::unique_ptr<Shape>> original;
      original.push_back(std::make_unique<Square>(2));
      original.push_back(std::make_unique<Rect>(1, 3));
      auto copy = deep_copy(original);
      for (auto& s : copy) s->grow(10);
      for (const auto& s : original) std::cout << "original: " << s->describe() << '\n';
      for (const auto& s : copy) std::cout << "copy: " << s->describe() << '\n';
  }
  ```

### F-Q25
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: The base declares `virtual void draw(long scale) const;`. A derived class meant to override it declares `void draw(int scale) const override;`. Because of `override`, this is a compile error; without `override` it would compile and silently declare a new, unrelated function.

### F-Q26
- subtopic: ST13
- type: explain
- difficulty: 3
- question: You port the C function `int parse_date(const char* s, struct date* out)` (returns 0 or an error code) to C++. It is used in two places: (a) validating what users type into a form, where malformed dates are frequent and the form must show *which* part is wrong; (b) reading the application's own built-in calendar file at start-up, where a malformed date means a corrupted installation and the program cannot continue. Design the C++ interface(s) — exceptions, `std::optional`, a value-or-error type (`std::expected` in C++23 or a variant/struct), or error codes — and **justify** your choice for each use, contrasting with the C version. State the strongest argument for the other side in at least one case.

### F-Q27
- subtopic: ST13
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>
  #include <optional>
  #include <string_view>

  std::optional<int> parse(std::string_view s) {
      if (s.empty()) return std::nullopt;
      return static_cast<int>(s.size());
  }

  int main() {
      std::cout << parse("abc").value_or(-1) << ' '
                << parse("").value_or(-1) << ' '
                << parse("").has_value() << '\n';
  }
  ```

### F-Q28
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: `Base& r = get_shape();` refers to an object that is **not** a `Derived` (the hierarchy is polymorphic). What does `dynamic_cast<Derived&>(r)` do?
- options: A) Returns a null reference B) Throws `std::bad_cast` C) Undefined behaviour, like a wrong `static_cast` D) Compile error, because references cannot be cast

### F-Q29
- subtopic: ST14
- type: true-false
- difficulty: 2
- question: For two unrelated classes `Widget` and `Gadget` (no inheritance between them), `static_cast<Gadget*>(widget_ptr)` compiles just like the C-style cast `(Gadget*)widget_ptr`.

### F-Q30
- subtopic: ST15
- type: explain
- difficulty: 3
- question: A C function gets the sign of a double with a union: `union { double d; uint64_t u; } p; p.d = x; return p.u >> 63;`. Ported to C++ unchanged it compiles and seems to work. Explain why it is undefined behaviour in standard C++ although it is valid C, why "it works on my compiler" is not a guarantee (what the optimiser is allowed to assume, and what warnings and sanitizers can and cannot tell you), and show the standard C++ replacement.

### F-Q31
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: GCC, C++ mode: which flag makes the compiler warn about `int i = -1; unsigned int u = i;`?
- options: A) `-Wall` B) `-Wextra` C) `-Wconversion` on its own D) `-Wsign-conversion`

### F-Q32
- subtopic: ST16
- type: explain
- difficulty: 3
- question: A colleague who is new to mixing C and C++ makes four claims about `extern "C"`: (1) "it makes the compiler compile the function body as C, so I can't use `std::string` inside"; (2) "I can declare `extern "C" void log_msg(int);` and `extern "C" void log_msg(const char*);` as overloads"; (3) "putting an `extern "C"` function into `namespace util` gives it a separate symbol from a global one with the same name"; (4) "if I forget `extern "C"` around a C library's declarations, the compiler will tell me". Evaluate each claim, explain what `extern "C"` really changes (relating it to how C and C++ name functions in object files), and show the dual-use header pattern.

### F-Q33
- subtopic: ST16
- type: mcq
- difficulty: 1
- question: Which header-protection technique does the Core Guidelines (SF.8) recommend because it is standard and portable?
- options: A) `#ifndef CFG_H` / `#define CFG_H` / … / `#endif` include guards B) `#pragma once`, because it is part of ISO C++ C) `#import "cfg.h"` D) None — the ODR makes duplicate inclusion harmless

### F-Q34
- subtopic: ST17
- type: exercise
- difficulty: 3
- language: cpp
- question: Port this pthread program to standard C++: four `std::thread`s each sum a quarter of 1…100 and add their partial sum to a shared total under a `std::mutex` with `std::lock_guard`; one-time initialisation uses `std::call_once` with a `std::once_flag` instead of `pthread_once`. Pass the range bounds as typed arguments (no `void*`). Join all threads, then print from `main`.
  ```c
  pthread_once_t once = PTHREAD_ONCE_INIT;
  pthread_mutex_t mtx = PTHREAD_MUTEX_INITIALIZER;
  long total = 0; int init_runs = 0;
  void init_tables(void) { ++init_runs; }
  void* worker(void* arg) {
      struct range* r = arg;
      pthread_once(&once, init_tables);
      long local = 0;
      for (int i = r->first; i <= r->last; ++i) local += i;
      pthread_mutex_lock(&mtx); total += local; pthread_mutex_unlock(&mtx);
      return NULL;
  }
  ```
- starter:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  long total = 0;
  int init_runs = 0;

  void init_tables() { ++init_runs; }

  // TODO: once_flag, mutex, void worker(int first, int last)

  int main() {
      std::vector<std::thread> threads;
      // TODO: start 4 workers for 1-25, 26-50, 51-75, 76-100; join them all
      std::cout << "init ran " << init_runs << " time(s)\n";
      std::cout << "total = " << total << '\n';
  }
  ```

### F-Q35
- subtopic: ST17
- type: mcq
- difficulty: 1
- question: A configuration table is read by many threads and updated rarely. The C code uses `pthread_rwlock_t`. Which standard C++ facility lets readers proceed concurrently?
- options: A) One `std::mutex` locked with `std::lock_guard` by readers and writers B) `std::shared_mutex`: readers take a `std::shared_lock`, the writer a `std::unique_lock`/`std::lock_guard` C) A `volatile bool writing` flag checked by readers D) `std::call_once`

## Answer Key

### F-Q1
- answer: A
- grading: 1 = A — C++ allows an inline function to be defined in every translation unit that uses it (one entity), while C's inline model needs an `extern` declaration in one translation unit to emit the external definition [S020, S013]. B is wrong for `inline`; C is the misconception "if it compiles as both it means the same" [S020]; D would create one copy per file and is not required.

### F-Q2
- answer: False
- grading: 1 = False — calling an undeclared function is illegal in C++ (and poor style in C) [S003]. 0 = True.

### F-Q3
- answer: B
- grading: 1 = B — plain enumerators leak into the enclosing scope, so `Red` is redeclared; `enum class` enumerators are scoped and don't convert implicitly to `int` (Enum.3) [S001]. D treats enumerators like macros.

### F-Q4
- answer: False
- grading: 1 = False — `const int a[]` as a parameter is really `const int* a` (array-to-pointer decay), so the size is lost and range-`for` cannot iterate it; it works only on an array whose size is visible (same scope) [S004, S001 P.4]. Fix: `std::span<const int>` or a container.

### F-Q5
- answer: 9
- accept: 9
- grading: 1 = `9`. `cr` is a reference to `x`, not a snapshot; `const` only forbids writing *through* `cr`. `p` is a const pointer (can't be re-pointed) to non-const `int`, so `*p += 1` makes `x` 9 [S002, S001]. 0 = `5` or `8`.

### F-Q6
- answer: B
- grading: 1 = B — a raw pointer is the non-owning "may be absent" parameter; `nullptr` means "none" (F.7, R.3) [S001, S002]. A cannot express "none" (no null references); C and D transfer ownership (misconception "pass smart pointers everywhere").

### F-Q7
- answer: C
- grading: 1 = C — arguments can only be omitted from the right; you cannot skip a middle argument [S022].

### F-Q8
- answer: A namespace groups the names like a prefix does, but the compiler enforces it: callers write `geo::distance` or opt in with a using-declaration, two libraries can both have a `distance`, and code inside the namespace needs no prefix [S016]. `using namespace std;` in a header is imposed on every file that includes it — it dumps all of `std` into the global namespace of client code, causing silent name clashes and ambiguities the client never asked for; SF.7 forbids it at global scope in headers [S001, S016]. Instead: write `std::` qualified names in the header (`std::string`, `std::vector`), and let `.cpp` files use using-declarations such as `using std::string;` locally if they want [S016].
- grading: 1 = namespace benefit + why header-specific harm (forced on all includers, clashes) + qualified names / local using-declarations; 0.5 = two of the three; 0 = "it's harmless".

### F-Q9
- expected:
  ```
  start
    level 1
      level 2
    back at 1
  end
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>

  int depth = 0;

  void log_line(const std::string& text) {
      std::cout << std::string(static_cast<std::size_t>(depth) * 2, ' ') << text << '\n';
  }

  class Indent {
  public:
      Indent() { ++depth; }
      ~Indent() { --depth; }
      Indent(const Indent&) = delete;
      Indent& operator=(const Indent&) = delete;
  };

  void walk(int n) {
      Indent guard;                       // restored on every exit path
      log_line("level " + std::to_string(n));
      if (n == 2) return;
      walk(n + 1);
      log_line("back at " + std::to_string(n));
  }

  int main() {
      log_line("start");
      walk(1);
      log_line("end");
  }
  ```
- answer: RAII ties the "undo" to the destructor of a scoped object, so it runs on every path — early return, normal exit, exception — and nobody can forget it; RAII is for any paired action, not only memory [S006, S005]. Copying is disabled so the level can't be decremented twice.
- grading: 1 = RAII class with deleted copy, no manual `++`/`--` in `walk`, output matches; 0.5 = output matches but copy not disabled or a manual decrement remains; 0 = wrong indentation / doesn't compile.

### F-Q10
- answer: A
- grading: 1 = A — `b` is destroyed during stack unwinding *before* the handler runs (`b`), the handler prints `x`, then `c` is constructed and, at the end of `f`, objects are destroyed in reverse order: `c`, then `a` [S005, S006]. B forgets that unwinding runs destructors before the catch; D reverses the final order.

### F-Q11
- answer: A
- grading: 1 = A [S006, S001 C.20]. D is the misconception that defaulting everything is always safest — explicitly declaring members can change which ones are generated [S006].

### F-Q12
- answer: (a) The implicit copy constructor copies `data_` memberwise, so `b1` and `b2` own the same array; at scope end *both* destructors run `delete[]` on it → double free (UB) [S006, S017]. It is worse than C because the destructor runs automatically: in C nothing is freed unless you call `free`, in C++ the bug fires even if you write no cleanup code. (b) Deep copy: copy constructor allocates and copies, copy assignment via copy-and-swap, destructor (rule of three; add `noexcept` moves for rule of five) [S006]. Move-only: `Buffer(const Buffer&) = delete;` + move constructor/assignment that transfer the pointer with `std::exchange` and leave the source empty [S006]. Rule of zero: store `std::vector<char>` (or `std::unique_ptr<char[]>` for move-only) and declare no special members [S006, S001 C.20]. (c) Packet buffer that must never be duplicated → move-only (e.g. a `std::unique_ptr<char[]>` member or deleted copy + moves): the compiler then rejects accidental copies; ordinary value type → rule of zero with `std::vector<char>`: correct copy and move for free, nothing to maintain.
- grading: 1 = double free explained + why worse than C + three designs + reasoned choices; 0.5 = (a) and (b) right but (c) unjustified, or one design missing; 0 = says the default copy is fine.

### F-Q13
- expected:
  ```
  3 2 1
  freed 3
  freed 2
  freed 1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <utility>

  struct Node {
      explicit Node(int v) : value{v} {}
      ~Node() { std::cout << "freed " << value << '\n'; }
      int value;
      std::unique_ptr<Node> next;
  };

  void push_front(std::unique_ptr<Node>& head, int v) {
      auto n = std::make_unique<Node>(v);
      n->next = std::move(head);          // the new node takes over the old list
      head = std::move(n);
  }

  int main() {
      std::unique_ptr<Node> head;
      for (int v = 1; v <= 3; ++v) push_front(head, v);
      for (const Node* p = head.get(); p != nullptr; p = p->next.get()) std::cout << p->value << ' ';
      std::cout << '\n';
  }   // the whole list is freed here
  ```
- answer: Each node exclusively owns the next one, so destroying the head destroys the chain front to back: `~Node` prints, then its `next` member is destroyed [S007, S004]. Ownership moves with `std::move`; `unique_ptr` is move-only, so accidental sharing is a compile error [S007]. (For very long lists the recursive destruction can be replaced by an iterative loop [S007] — not needed here.)
- grading: 1 = `unique_ptr` links, `make_unique` + `std::move`, no manual memory management, output matches; 0.5 = output matches but uses `new` or a raw `next` with manual cleanup; 0 = leak/double free or doesn't compile.

### F-Q14
- answer: False
- grading: 1 = False — `unique_ptr<int>` uses `delete`, not `delete[]`: mismatched forms are UB even for `int`. Use `std::unique_ptr<int[]>` (e.g. `std::make_unique<int[]>(10)`) or `std::vector<int>` [S007, S002].

### F-Q15
- answer: B
- grading: 1 = B — each `shared_ptr` constructed from a raw pointer creates its own control block, so the object is deleted twice [S007]. A is the misconception "two shared_ptrs from the same raw pointer are fine".

### F-Q16
- answer: std::string_view
- accept: std::string_view | string_view
- grading: 1 = `std::string_view` [S004, S008]. 0 = `const char*` (loses length, needs `c_str()`), `const std::string&` (a literal argument creates a temporary `std::string`).

### F-Q17
- answer: `Config::name` is a non-owning view of the characters of the local `n`; `n` is destroyed when `load` returns, so `c.name` dangles and printing it is UB [S008]. It is the C bug of returning (or storing) a `const char*` that points into a local or freed buffer; a `string_view` does not keep its string alive [S008, S011]. Fix: make the member own its data — `struct Config { std::string name; };` (and `return Config{std::move(n)};` or just `Config{n}`); keep `std::string_view` for parameters, not for stored data [S008].
- grading: 1 = dangling explained + C analogy + owning `std::string` member; 0.5 = bug identified without a correct fix or without the analogy; 0 = thinks the view copies the characters.

### F-Q18
- answer: B
- grading: 1 = B — concurrent `const` use of one container is fine, but an operation that modifies it (and may invalidate iterators/rebalance) must not run concurrently with any other use; protect the map with a mutex (or `std::shared_mutex`) [S008]. C is the misconception "STL containers are thread-safe"; A and D are wrong.

### F-Q19
- answer: 2 5
- accept: 2 5
- grading: 1 = `2 5` — `insert` returns `(iterator, bool)`; `ok` is true only for new elements 4 and 5 (the second 4 and the 2 already exist); the set ends as {1, 2, 3, 4, 5} [S016]. 0.5 = `2` correct with wrong size; 0 = otherwise.

### F-Q20
- expected:
  ```
  fig date kiwi pear apple banana
  longer than 4: 2
  first k-word: kiwi
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  int main() {
      std::vector<std::string> words{"pear", "fig", "banana", "kiwi", "apple", "date"};
      std::sort(words.begin(), words.end(), [](const std::string& a, const std::string& b) {
          if (a.size() != b.size()) return a.size() < b.size();
          return a < b;
      });
      for (const auto& w : words) std::cout << w << ' ';
      std::cout << '\n';

      std::size_t min_len = 4;
      auto longer = std::count_if(words.begin(), words.end(),
                                  [min_len](const std::string& w) { return w.size() > min_len; });
      std::cout << "longer than " << min_len << ": " << longer << '\n';

      char letter = 'k';
      auto it = std::find_if(words.begin(), words.end(),
                             [letter](const std::string& w) { return !w.empty() && w[0] == letter; });
      if (it != words.end()) std::cout << "first " << letter << "-word: " << *it << '\n';
  }
  ```
- answer: A typed lambda comparator replaces the `void*` callback (no casts; the compiler can inline it) [S009, S010]; `count_if`/`find_if` with capturing lambdas replace the hand-written loops and name the intent [S004, S009].
- grading: 1 = `std::sort` + two-level lambda, capturing lambdas in `count_if` and `find_if`, output matches; 0.5 = output matches but hand-written loops or globals instead of captures; 0 = wrong order / doesn't compile.

### F-Q21
- answer: A
- grading: 1 = A [S009]. B is the misconception "overloaded `&&` short-circuits"; C is wrong — `<<` is written as a non-member so the stream is the left operand [S009]; D is wrong — postfix takes a dummy `int` parameter [S009].

### F-Q22
- answer: `T` is deduced independently from each argument: `1` gives `T = int`, `2.5` gives `T = double`; the deductions conflict and no implicit conversion is considered during deduction, so there is no viable `add` [S023]. Fixes: specify the argument explicitly, `add<double>(1, 2.5)` [S023]; convert at the call site, `add(1.0, 2.5)`; or declare two type parameters, `template <typename A, typename B> auto add(A a, B b) { return a + b; }`. The macro "works" only because it is blind text substitution: it has no types, evaluates its arguments as often as they appear, and would equally accept nonsense; the template type-checks the call and forces the mixed-type decision to be explicit [S022, S010].
- grading: 1 = per-argument deduction conflict + two valid fixes + argument why type checking beats the macro; 0.5 = reason right but one fix / no comparison; 0 = "templates are macros".

### F-Q23
- answer: A
- grading: 1 = A — concepts are checked at compile time at the call site and produce a direct diagnostic [S010]. B and C are the misconceptions "concepts add runtime checks" / "documentation only"; D is false — the unconstrained version fails to compile, just with a worse message.

### F-Q24
- expected:
  ```
  original: square 2
  original: rect 1x3
  copy: square 20
  copy: rect 10x30
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <string>
  #include <vector>

  struct Shape {
      virtual ~Shape() = default;
      virtual void grow(int k) = 0;
      virtual std::string describe() const = 0;
      virtual std::unique_ptr<Shape> clone() const = 0;
  protected:
      Shape() = default;
      Shape(const Shape&) = default;
      Shape& operator=(const Shape&) = default;
  };

  struct Square final : Shape {
      explicit Square(int s) : side{s} {}
      void grow(int k) override { side *= k; }
      std::string describe() const override { return "square " + std::to_string(side); }
      std::unique_ptr<Shape> clone() const override { return std::make_unique<Square>(*this); }
      int side;
  };

  struct Rect final : Shape {
      Rect(int width, int height) : w{width}, h{height} {}
      void grow(int k) override { w *= k; h *= k; }
      std::string describe() const override {
          return "rect " + std::to_string(w) + "x" + std::to_string(h);
      }
      std::unique_ptr<Shape> clone() const override { return std::make_unique<Rect>(*this); }
      int w, h;
  };

  std::vector<std::unique_ptr<Shape>> deep_copy(const std::vector<std::unique_ptr<Shape>>& src) {
      std::vector<std::unique_ptr<Shape>> out;
      for (const auto& s : src) out.push_back(s->clone());
      return out;
  }

  int main() {
      std::vector<std::unique_ptr<Shape>> original;
      original.push_back(std::make_unique<Square>(2));
      original.push_back(std::make_unique<Rect>(1, 3));
      auto copy = deep_copy(original);
      for (auto& s : copy) s->grow(10);
      for (const auto& s : original) std::cout << "original: " << s->describe() << '\n';
      for (const auto& s : copy) std::cout << "copy: " << s->describe() << '\n';
  }
  ```
- answer: A virtual `clone()` lets each dynamic type copy itself completely, avoiding slicing; the base's copy operations are protected so client code cannot slice by accident (C.67, ES.63) [S001]. Ownership of each copy is returned as `std::unique_ptr<Shape>`, destroyed through the virtual destructor [S001 C.35].
- grading: 1 = pure virtual `clone` overridden in both classes returning `unique_ptr<Shape>`, `deep_copy` via `clone`, output matches; 0.5 = output matches but `clone` implemented with a type switch/`dynamic_cast` chain; 0 = copies share objects (copies' growth changes the originals) or doesn't compile.

### F-Q25
- answer: True
- grading: 1 = True — `draw(int)` has a different parameter type, so it does not override `draw(long)`; `override` turns the silent mismatch into a compile error (C.128) [S001]. 0 = False.

### F-Q26
- answer: Model answer (other choices earn full marks when justified): (a) Form validation → a **value-based** result: failure is expected and frequent, it is handled by the immediate caller, and the caller needs the *reason* ("month out of range"), so a value-or-error type — `std::expected<Date, DateError>` in C++23, or today a `std::variant<Date, DateError>`/struct — fits; `std::optional<Date>` would lose the reason [S014, S027]; exceptions should not be used for normal control flow (E.3) [S001]. Contrast with C: the error is part of the return type and cannot be silently ignored the way an `int` code or out-parameter can [S005, S014]. (b) Built-in calendar at start-up → **throw an exception** (a purpose-designed type, E.14): the failure is exceptional, the code that detects it cannot fix it, the error must propagate up to `main` to report and stop, and RAII cleans up on the way; on the non-failing path exceptions cost almost nothing [S001, S005]. Strongest counter-argument: the S001 E.25–E.28 / S014 camp would keep one value-based `parse_date` for both and let the start-up code turn the error into a fatal exit — one API, no hidden control flow, and usable in builds without exceptions; conversely, exception advocates (S004/S005) would accept a throwing parser plus a non-throwing `try_parse` for the form. A good answer may also offer both entry points over one implementation.
- grading: 1 = a justified mechanism for each use (≥ 2 criteria: expected vs exceptional, reason needed, propagation distance, environment) + C contrast + a stated counter-argument; 0.5 = sensible choices with thin justification or no counter-argument; 0 = one mechanism declared universally correct without reasons, or exceptions for routine form input without justification.

### F-Q27
- answer: 3 -1 0
- accept: 3 -1 0
- grading: 1 = `3 -1 0` — `value_or` returns the contained value or the fallback; `has_value()` of an empty optional is `false`, printed as 0 [S027]. 0 = otherwise.

### F-Q28
- answer: B
- grading: 1 = B — the reference form of `dynamic_cast` throws `std::bad_cast` on failure (the pointer form returns `nullptr`) [S031]. A: there are no null references; C describes `static_cast`; D is false.

### F-Q29
- answer: False
- grading: 1 = False — `static_cast` refuses a conversion between unrelated class pointers (compile error), while the C cast silently falls back to `reinterpret_cast` and compiles; that is why the Core Guidelines prefer named casts (ES.49) [S001, S031].

### F-Q30
- answer: C allows reading a union member other than the one last written ("type punning"); in standard C++ only the active member may be read, so reading `u` after writing `d` is UB [S011]. It "works" because many compilers tolerate it as an extension — not a guarantee, and other compilers, flags or optimisation levels may differ [S011]. Related rule: the optimiser assumes objects are accessed only through their own type (or `char`/`unsigned char`/`std::byte`), which is why the pointer-cast version `*(uint64_t*)&x` is also UB and can be miscompiled [S011]. Warnings don't save you: `-Wstrict-aliasing` is only a heuristic and silence proves nothing [S019]; ASan/UBSan don't check aliasing or punning, so a clean sanitizer run is no evidence either [S018]. Replacement: `return std::bit_cast<std::uint64_t>(x) >> 63;` (C++20, `<bit>`) or `std::memcpy` into a `std::uint64_t` — both copy the object representation and are well-defined [S011].
- grading: 1 = C vs C++ rule (only active member) + why it appears to work / optimiser assumption + tools can't prove absence + `bit_cast`/`memcpy` fix; 0.5 = UB and fix without the "why it seems to work"/tools part; 0 = claims unions are a valid C++ pun.

### F-Q31
- answer: D
- grading: 1 = D — in C++ `-Wconversion` does not report signed/unsigned conversions unless `-Wsign-conversion` is also given, and neither is part of `-Wall`/`-Wextra` [S019]. A/B are the misconception "`-Wall` enables all warnings".

### F-Q32
- answer: (1) False — `extern "C"` changes *linkage*, not the language: the body is ordinary C++ and may use `std::string`; only the name/calling convention seen by the linker follows C rules [S012]. (2) False — C symbols are just the function name (no mangling), so two `extern "C"` functions with one name would be the same symbol; `extern "C"` functions cannot be overloaded [S012]. (3) False — the namespace does not enter the C symbol: `util::f` and `::f` declared `extern "C"` name the same function [S012]. (4) False — it compiles; the C++ compiler emits a call to the *mangled* name, and the error appears only at **link** time as an undefined reference, because the C library defines the plain name [S002]. Background: C++ encodes parameter types (and namespaces) into symbol names so overloads get distinct symbols; C does not [S012]. Dual-use header:
  ```cpp
  #ifdef __cplusplus
  extern "C" {
  #endif
  int lib_open(const char* path);
  void lib_close(int h);
  #ifdef __cplusplus
  }
  #endif
  ```
  [S002, S012].
- grading: 1 = all four evaluated correctly with reasons + mangling explanation + dual-use header; 0.5 = three of four or header missing; 0 = believes `extern "C"` compiles code as C.

### F-Q33
- answer: A
- grading: 1 = A — SF.8 asks for include guards; `#pragma once` is widely supported but non-standard [S001]. D is false: repeated class definitions in one translation unit are errors.

### F-Q34
- expected:
  ```
  init ran 1 time(s)
  total = 5050
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  long total = 0;
  int init_runs = 0;

  void init_tables() { ++init_runs; }

  std::once_flag init_flag;
  std::mutex total_mutex;

  void worker(int first, int last) {
      std::call_once(init_flag, init_tables);
      long local = 0;
      for (int i = first; i <= last; ++i) local += i;
      std::lock_guard<std::mutex> lock(total_mutex);
      total += local;
  }

  int main() {
      std::vector<std::thread> threads;
      for (int t = 0; t < 4; ++t) threads.emplace_back(worker, t * 25 + 1, t * 25 + 25);
      for (auto& th : threads) th.join();
      std::cout << "init ran " << init_runs << " time(s)\n";
      std::cout << "total = " << total << '\n';
  }
  ```
- answer: `std::thread` starts on construction and takes typed arguments, replacing `pthread_create` + `void*` [S024, S026]; `std::call_once` replaces `pthread_once` [S024]; `std::lock_guard` replaces the lock/unlock pair (CP.20) [S001]; all threads are joined before printing, so the output is deterministic and no joinable `std::thread` is destroyed (which would call `std::terminate`) [S024].
- grading: 1 = typed thread arguments, `call_once`, `lock_guard`, every thread joined, output matches; 0.5 = output matches but bare `lock()`/`unlock()` or a static-bool "once" check; 0 = data race on `total`, missing join, or wrong output.

### F-Q35
- answer: B
- grading: 1 = B — `std::shared_mutex` with `std::shared_lock` for readers is the `pthread_rwlock_t` equivalent [S024, S015]. A is correct but serialises the readers; C is not synchronisation at all (CP.8) [S001]; D is for one-time initialisation.
