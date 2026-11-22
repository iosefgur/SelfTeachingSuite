# Week 1 review — C to C++ basics, references, overloading, RAII, copy/move (day 7)

Covers L01–L05 (ST01–ST06). 17 questions. Pass mark 70 %.
(ST01 has 3 questions instead of the 2 in the spec so that every subtopic reaches ≥ 10 questions course-wide.)

## Questions

### W1-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: Which of these block-scope declarations is valid C but rejected by a C++ compiler?
- options: A) `int delete_count = 0;` B) `const int retries;` C) `int f(void);` D) `double ratio = 1 / 3;`

### W1-Q2
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: Given `enum Level { Low, High };`, the enumerator `Low` has type `int` in C++, exactly as it does in (pre-C23) C.

### W1-Q3
- subtopic: ST01
- type: explain
- difficulty: 2
- question: A C library reports errors with `setjmp`/`longjmp`: `parse_file()` calls `setjmp`, and deep helpers call `longjmp` back to it on a syntax error. You port the helpers to C++, and they now keep `std::string` and `std::vector<int>` locals. The code still compiles. Explain what goes wrong when a helper `longjmp`s, why this did not matter in C, and what C++ uses instead.

### W1-Q4
- subtopic: ST02
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>

  enum class Dir { North, East, South, West };

  constexpr int turns(Dir from, Dir to) {
      return (static_cast<int>(to) - static_cast<int>(from) + 4) % 4;
  }

  int main() {
      std::cout << turns(Dir::West, Dir::East) << ' ' << turns(Dir::South, Dir::East) << '\n';
  }
  ```

### W1-Q5
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: Which of these initialisations is a *narrowing* conversion that the compiler diagnoses because of the braces?
- options: A) `double d{3};` B) `long big{7};` C) `unsigned char b{300};` D) `int i = 2.9;`

### W1-Q6
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: cpp
- question: Port this C fragment to modern C++: no macros, no plain `enum`, no index loop. Use a `constexpr` constant, a `constexpr` function (fix the macro's precedence bug — the *intended* value is `(score + 5) * 100 / 20`), an `enum class Grade`, and a range-`for` over a `std::array` (or a C array in scope). Print each percentage and the grade as a number.
  ```c
  #define NUM_SCORES 4
  #define PERCENT(part, whole) part * 100 / whole
  enum grade { FAIL, PASS };

  int scores[NUM_SCORES] = {3, 7, 9, 10};
  for (int i = 0; i < NUM_SCORES; ++i) {
      int p = PERCENT(scores[i] + 5, 20);      /* bug: expands to scores[i] + 5 * 100 / 20 */
      enum grade g = p >= 50 ? PASS : FAIL;
      printf("%d %d\n", p, g);
  }
  ```
- starter:
  ```cpp
  #include <array>
  #include <iostream>

  // TODO: constexpr constant, constexpr percent(), enum class Grade

  int main() {
      // TODO: scores in a std::array, range-for, print "<percent> <grade as int>"
  }
  ```

### W1-Q7
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: Given `int a = 1, b = 2; const int* p = &a; int* const q = &a;`, which statement compiles?
- options: A) `*p = 3;` B) `q = &b;` C) `p = &b;` D) None of them — both pointers are fully read-only

### W1-Q8
- subtopic: ST03
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>

  void bump(int& x, int& y) { x += 1; y += 10; }

  int main() {
      int n = 0;
      bump(n, n);
      int& r = n;
      int m = 100;
      r = m;
      m = 5;
      std::cout << n << ' ' << m << '\n';
  }
  ```

### W1-Q9
- subtopic: ST03
- type: explain
- difficulty: 3
- question: `std::string make();` returns a string by value, and `std::min(a, b)` returns a `const T&` to one of its two arguments. For each line, say whether the variable is safe to use on the next line or dangles, and state the rule that decides it. Then fix every dangling line.
  ```cpp
  const std::string& a = make();                          // (1)
  const std::string& b = std::min(make(), std::string("zz")); // (2)
  std::string        c = std::min(make(), std::string("zz")); // (3)
  ```

### W1-Q10
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: Given
  ```cpp
  void beep(int times, int pitch = 440);
  void (*fp)(int, int) = beep;
  ```
  which of the calls `beep(2);` and `fp(2);` compile?
- options: A) Both — the default argument travels with the function B) Only `beep(2);` C) Only `fp(2);` D) Neither — a function with a default argument cannot be assigned to a pointer

### W1-Q11
- subtopic: ST04
- type: short
- difficulty: 1
- question: A library declares `namespace lib { ____ namespace v2 { void f(); } namespace v1 { void f(); } }` so that existing callers writing `lib::f()` automatically get version 2 while `lib::v1::f()` stays available. Which keyword fills the blank?

### W1-Q12
- subtopic: ST05
- type: short
- difficulty: 2
- question: What does this program print (one line)?
  ```cpp
  #include <iostream>

  struct Tag {
      char c;
      explicit Tag(char ch) : c{ch} { std::cout << '<' << c; }
      ~Tag() { std::cout << '>' << c; }
  };

  struct Pair { Tag first{'a'}; Tag second{'b'}; };

  int run(bool early) {
      Tag t{'t'};
      if (early) return 1;
      Pair p;
      return 0;
  }

  int main() {
      run(true);
      std::cout << '-';
      run(false);
      std::cout << '\n';
  }
  ```

### W1-Q13
- subtopic: ST05
- type: exercise
- difficulty: 3
- language: cpp
- question: Port this C module to C++. Put the code in `namespace job` (instead of a prefix), replace the macro with a `constexpr` constant, and replace the `goto` cleanup ladder with an RAII class `Handle` (explicit constructor that calls `res_acquire`, destructor that calls `res_release`, copying disabled). `job::process` must contain no `goto` and no explicit `res_release` call. Keep the simulated C API unchanged.
  ```c
  #define STEPS 3
  int job_process(int fail_step) {
      int rc = -1;
      handle* db = res_acquire("db");
      if (db == NULL) return -1;
      handle* lg = res_acquire("log");
      if (lg == NULL) goto out_db;
      for (int i = 1; i <= STEPS; ++i) {
          if (i == fail_step) goto out_log;
          printf("step %d\n", i);
      }
      rc = 0;
  out_log:
      res_release(lg);
  out_db:
      res_release(db);
      return rc;
  }
  ```
- starter:
  ```cpp
  #include <iostream>

  // ---- simulated C API (do not change) ----
  struct handle { const char* name; };
  handle slots[4];
  int used = 0;
  handle* res_acquire(const char* name) {
      std::cout << "acquire " << name << '\n';
      slots[used].name = name;
      return &slots[used++];
  }
  void res_release(handle* h) { std::cout << "release " << h->name << '\n'; }
  // -----------------------------------------

  // TODO: namespace job { constexpr steps; class Handle; int process(int fail_step); }

  int main() {
      int rc = job::process(2);
      std::cout << "rc=" << rc << '\n';
      rc = job::process(0);
      std::cout << "rc=" << rc << '\n';
  }
  ```

### W1-Q14
- subtopic: ST05
- type: true-false
- difficulty: 1
- question: `struct` and `class` differ only in default access: members (and bases) of a `struct` are public by default, those of a `class` are private.

### W1-Q15
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: cpp
- question: `Pixels` owns a heap array and is not copyable. Add a **move constructor** and a **move assignment operator** (both `noexcept`, using `std::exchange`, self-move-safe, no leak of the target's old array) so that `main` compiles and prints the expected sizes: a moved-from `Pixels` must report size 0.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>

  class Pixels {
  public:
      explicit Pixels(std::size_t n) : n_{n}, p_{new int[n]{}} {}
      ~Pixels() { delete[] p_; }
      Pixels(const Pixels&) = delete;
      Pixels& operator=(const Pixels&) = delete;

      // TODO: move constructor and move assignment

      void fill(int v) { for (std::size_t i = 0; i < n_; ++i) p_[i] = v; }
      std::size_t size() const { return n_; }
      int at(std::size_t i) const { return p_[i]; }
  private:
      std::size_t n_;
      int* p_;
  };

  int main() {
      Pixels a(3);
      a.fill(7);
      Pixels b = std::move(a);
      Pixels c(1);
      c = std::move(b);
      std::cout << "sizes: " << a.size() << ' ' << b.size() << ' ' << c.size() << '\n';
      std::cout << "c[2] = " << c.at(2) << '\n';
  }
  ```

### W1-Q16
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: A class owns a `malloc`ed buffer through a raw pointer and has a hand-written destructor that frees it. Under the rule of three, which other members must you also define (or delete)?
- options: A) The copy constructor and the copy assignment operator B) The default constructor and `operator==` C) Nothing — the compiler-generated copy duplicates the pointer, which is all a copy needs D) Only a move constructor

### W1-Q17
- subtopic: ST06
- type: explain
- difficulty: 3
- question: `class Image { unsigned char* pixels_; int w_, h_; std::string name_; public: Image(int w, int h); ~Image(); };` — the destructor does `delete[] pixels_`, and nothing else is declared. Images are stored in a `std::vector<Image>` and returned from functions. (a) What goes wrong with this class today? (b) Compare two fixes — writing the rule-of-five members by hand vs. the rule of zero with a `std::vector<unsigned char>` member — and say which you would choose and why. (c) What does marking a hand-written move constructor `noexcept` promise, and why is that promise appropriate for it?

## Answer Key

### W1-Q1
- answer: B
- grading: 1 = B — C++ requires a `const` object to be initialised [S020]; C accepts an uninitialised block-scope `const`. A is fine (`delete_count` only *contains* a keyword; misconception "any keyword-like name breaks"), C and D are valid in both languages.

### W1-Q2
- answer: False
- grading: 1 = False. In C (before C23) enumeration constants have type `int`; in C++ they have the enumeration's type (`Level`), which still converts implicitly to `int` for a plain enum [S020]. 0 = True.

### W1-Q3
- answer: `longjmp` jumps over the C++ frames without running destructors; skipping frames that hold objects with non-trivial destructors is undefined behaviour — in practice the strings'/vectors' heap memory leaks and any other resources they hold are never released [S020]. In C, locals had no destructors, so jumping over them lost nothing that wasn't already managed by hand. C++ uses exceptions: a helper `throw`s a purpose-designed exception, the stack unwinds and every destructor runs (RAII), and `parse_file()` catches it [S020, S005]. Same code, different meaning: it compiles but silently becomes UB [S020].
- grading: 1 = destructors skipped / UB + why harmless in C (no destructors) + exceptions/RAII as replacement; 0.5 = two of the three; 0 = "longjmp works the same in C++".

### W1-Q4
- answer: 2 3
- accept: 2 3 | 2 3\n
- grading: 1 = `2 3`. West=3→East=1: (1−3+4)%4 = 2; South=2→East=1: (1−2+4)%4 = 3. `enum class` values need `static_cast<int>` [S001]; `constexpr` functions are ordinary functions that may also run at compile time [S001]. 0 = anything else.

### W1-Q5
- answer: C
- grading: 1 = C — 300 does not fit in `unsigned char`, so `{}` rejects it (ES.23) [S001, S032]. A and B are not narrowing (the constants fit exactly). D *does* lose information but uses `=`, so it compiles silently — that is the C behaviour braces protect against (misconception "brace-init is just style").

### W1-Q6
- expected:
  ```
  40 0
  60 1
  70 1
  75 1
  ```
- solution:
  ```cpp
  #include <array>
  #include <iostream>

  constexpr int num_scores = 4;
  constexpr int percent(int part, int whole) { return part * 100 / whole; }
  enum class Grade { Fail, Pass };

  int main() {
      std::array<int, num_scores> scores{3, 7, 9, 10};
      for (int s : scores) {
          const int p = percent(s + 5, 20);
          const Grade g = p >= 50 ? Grade::Pass : Grade::Fail;
          std::cout << p << ' ' << static_cast<int>(g) << '\n';
      }
  }
  ```
- answer: `constexpr int num_scores = 4;` and `constexpr int percent(int, int)` replace the macros (the function receives the *value* `s + 5`, so the precedence bug disappears) [S004, S001 ES.31]; `enum class Grade` needs an explicit `static_cast<int>` to print (Enum.3) [S001]; range-`for` removes the index and the signed/unsigned comparison [S004].
- grading: 1 = no macros, `constexpr` constant and function, `enum class`, range-for, output matches; 0.5 = output matches but keeps a macro, a plain enum or the index loop; 0 = wrong output (e.g. 28/32/34/35 from the macro bug) or doesn't compile.

### W1-Q7
- answer: C
- grading: 1 = C. `p` is a pointer **to const** — it can be re-pointed but not written through (A fails); `q` is a **const pointer** — it can write `*q` but cannot be re-pointed (B fails) [S001]. D is the misreading that `const` anywhere freezes everything.

### W1-Q8
- answer: 100 5
- accept: 100 5
- grading: 1 = `100 5`. `bump(n, n)` binds both references to `n` → `n` = 11; `r = m` assigns 100 *to n* (a reference cannot be reseated); changing `m` later does not affect `n` [S002]. 0 = `11 5` (thinks `r = m` rebinds) or `5 5`.

### W1-Q9
- answer: (1) safe: the temporary returned by `make()` is bound *directly* to a `const&`, so its lifetime is extended to that of `a` [S011]. (2) dangles: the `const&` binds to the reference *returned by* `std::min`, not directly to a temporary, so no lifetime extension; both temporaries die at the end of the full-expression and `b` refers to a destroyed string [S011]. (3) safe: `c` is a new `std::string` copied from the referenced temporary before the full-expression ends. Fix for (2): hold the result by value, `std::string b = std::min(make(), std::string("zz"));` (or keep the arguments in named variables). Rule: lifetime extension happens only when a temporary is bound directly to a `const T&` (or `T&&`), never through a function returning a reference or through a view [S011].
- grading: 1 = all three classified correctly + the "direct binding only" rule + a correct fix for (2); 0.5 = classification right but rule missing/wrong, or rule right with one misclassification; 0 = claims a `const&` always keeps a temporary alive.

### W1-Q10
- answer: B
- grading: 1 = B. Default arguments belong to the declaration, not to the function's type; the pointer's type `void(*)(int, int)` has no default, so `fp(2)` is an error [S021]. A is the misconception "defaults are part of the signature".

### W1-Q11
- answer: inline
- accept: inline | inline namespace
- grading: 1 = `inline` — members of an inline namespace are found as members of the enclosing namespace, the standard library-versioning technique [S016]. 0 = `using`, `static`, `export`.

### W1-Q12
- answer: <t>t-<t<a<b>b>a>t
- accept: <t>t-<t<a<b>b>a>t
- grading: 1 = exact string. On the early return only `t` exists and is destroyed. Otherwise `t` is built, then `p`'s members in declaration order (`a`, `b`); at scope exit destruction runs in reverse: `b`, `a`, then `t` [S005, S006]. 0.5 = right objects but members destroyed in construction order (`>a>b`); 0 = anything else.

### W1-Q13
- expected:
  ```
  acquire db
  acquire log
  step 1
  release log
  release db
  rc=-1
  acquire db
  acquire log
  step 1
  step 2
  step 3
  release log
  release db
  rc=0
  ```
- solution:
  ```cpp
  #include <iostream>

  // ---- simulated C API (do not change) ----
  struct handle { const char* name; };
  handle slots[4];
  int used = 0;
  handle* res_acquire(const char* name) {
      std::cout << "acquire " << name << '\n';
      slots[used].name = name;
      return &slots[used++];
  }
  void res_release(handle* h) { std::cout << "release " << h->name << '\n'; }
  // -----------------------------------------

  namespace job {

  constexpr int steps = 3;

  class Handle {
  public:
      explicit Handle(const char* name) : h_{res_acquire(name)} {}
      ~Handle() { res_release(h_); }
      Handle(const Handle&) = delete;
      Handle& operator=(const Handle&) = delete;
  private:
      handle* h_;
  };

  int process(int fail_step) {
      Handle db{"db"};
      Handle lg{"log"};
      for (int i = 1; i <= steps; ++i) {
          if (i == fail_step) return -1;     // both destructors run, in reverse order
          std::cout << "step " << i << '\n';
      }
      return 0;
  }

  }  // namespace job

  int main() {
      int rc = job::process(2);
      std::cout << "rc=" << rc << '\n';
      rc = job::process(0);
      std::cout << "rc=" << rc << '\n';
  }
  ```
- answer: Each acquired resource is owned by a `Handle` whose destructor releases it; objects are destroyed in reverse order of construction on every exit path, so the `goto` ladder disappears [S006, S005]. `namespace job` replaces the `job_` prefix [S016]; `constexpr int steps` replaces the macro [S004]; `explicit` and deleted copies prevent accidental conversions and double release [S001 C.46, S006].
- grading: 1 = RAII class with explicit ctor + deleted copy, no goto/manual release in `process`, namespace + constexpr, output matches; 0.5 = output matches but copying allowed, or still a manual release on one path, or keeps the macro/prefix; 0 = wrong release order, double release, or doesn't compile.

### W1-Q14
- answer: True
- grading: 1 = True — the only difference is the default access (and default inheritance access); both can have constructors, member functions and destructors [S001]. 0 = False.

### W1-Q15
- expected:
  ```
  sizes: 0 0 3
  c[2] = 7
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>

  class Pixels {
  public:
      explicit Pixels(std::size_t n) : n_{n}, p_{new int[n]{}} {}
      ~Pixels() { delete[] p_; }
      Pixels(const Pixels&) = delete;
      Pixels& operator=(const Pixels&) = delete;

      Pixels(Pixels&& other) noexcept
          : n_{std::exchange(other.n_, 0)}, p_{std::exchange(other.p_, nullptr)} {}

      Pixels& operator=(Pixels&& other) noexcept {
          if (this != &other) {
              delete[] p_;
              n_ = std::exchange(other.n_, 0);
              p_ = std::exchange(other.p_, nullptr);
          }
          return *this;
      }

      void fill(int v) { for (std::size_t i = 0; i < n_; ++i) p_[i] = v; }
      std::size_t size() const { return n_; }
      int at(std::size_t i) const { return p_[i]; }
  private:
      std::size_t n_;
      int* p_;
  };

  int main() {
      Pixels a(3);
      a.fill(7);
      Pixels b = std::move(a);
      Pixels c(1);
      c = std::move(b);
      std::cout << "sizes: " << a.size() << ' ' << b.size() << ' ' << c.size() << '\n';
      std::cout << "c[2] = " << c.at(2) << '\n';
  }
  ```
- answer: The move constructor steals the pointer and size with `std::exchange`, leaving the source empty (`nullptr`, 0) so its destructor's `delete[] nullptr` is harmless; move assignment first frees its own array, then steals; both are `noexcept` [S006]. (A move-and-swap assignment is also fine.) The moved-from object is valid but empty [S031].
- grading: 1 = both moves `noexcept`, source left empty, target's old array freed, self-move safe, output matches; 0.5 = output matches but leaks `c`'s old array or omits `noexcept`; 0 = shallow copy leaving two owners (double delete), or doesn't compile.

### W1-Q16
- answer: A
- grading: 1 = A — destructor, copy constructor and copy assignment come together (rule of three; C.21) [S006, S001]. C is exactly the C struct-copy bug: two objects share the buffer and both free it (double free) [S006]. D: a move constructor alone leaves copying broken.

### W1-Q17
- answer: (a) The implicit copy constructor/assignment copy the raw `pixels_` pointer, so a copy (e.g. when the vector reallocates using copies, or when an `Image` is copied) shares the buffer and both destructors `delete[]` it → double free/UB; and because a destructor is user-declared, no implicit move operations are generated, so "moves" silently copy [S006]. (b) Rule of five by hand: deep-copying copy ctor/assignment (copy-and-swap), `noexcept` move ctor/assignment with `std::exchange` plus the destructor — five members to keep correct whenever a field is added [S006]. Rule of zero: make the member `std::vector<unsigned char> pixels_;`, delete the destructor; copy, move and destruction are all generated correctly and stay correct [S006, S001 C.20]. Prefer the rule of zero: less code, no way to forget a member, same performance. (c) `noexcept` promises the function never throws; a move only transfers pointers/handles (no allocation), so it cannot fail, and S005/S006 recommend `noexcept` for exactly such no-fail operations so callers (including library code) can rely on it [S006, S005].
- grading: 1 = (a) double free + suppressed moves, (b) fair comparison with a reasoned choice (rule of zero expected; rule of five accepted if justified, e.g. a C API requires the raw buffer), (c) "never throws" + "a move only shuffles pointers, so it cannot fail" (mentioning that containers can then rely on it is a bonus); 0.5 = two of the three parts; 0 = says the default copy is fine.
