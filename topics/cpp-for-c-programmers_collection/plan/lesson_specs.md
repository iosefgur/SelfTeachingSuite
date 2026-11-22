# C++ for C programmers — Lesson & Exam Specs (brief for writers)

Read first: `.claude/skills/curriculum-design/SKILL.md` (lesson template, question block shape,
code questions, exam structure), `plan/subtopics.json`, `plan/teaching_plan.md`, and the
source summaries in `sources/` you are told to cite. This file says **what** to write; the
skill says **how** it must look.

## Writer conventions (apply to every file)
- **Files**: lessons → `plan/lessons/L##-<slug>.md` (file names fixed below); quizzes →
  `plan/exams/Q-L##.md`; reviews → `plan/exams/W1-review.md`, `W2-review.md`, `W3-review.md`; final → `plan/exams/final.md`.
- **Question IDs**: lesson checks `L03-Q1…`; quizzes `Q-L03-1…`; reviews `W1-Q1…`, `W2-Q1…`, `W3-Q1…`; final `F-Q1…`.
  Never reuse an ID; never copy a question verbatim between files (re-use an idea only with new code/numbers).
- **Every question** carries `subtopic`, `type`, `difficulty`; exams put `answer`/`grading` only in `## Answer Key`.
  Lessons keep `answer`/`grading` inline (teacher-only) per the skill template.
- **Type mix**: ≤ 40 % mcq per file; use `true-false`, `short` (with `accept:` list), `explain`, `exercise`.
  Distractors must come from the misconceptions listed per lesson below.
- **Code**: every code block and code question uses `language: cpp`, **C++20**, and must compile with
  **MSVC 19.5x (`/std:c++20 /EHsc /W4`) AND GCC 11+/Clang 14+ (`-std=c++20 -Wall -Wextra -pedantic`)** with no warnings that matter.
  - No compiler extensions: no VLAs, no `<bits/stdc++.h>`, no `__attribute__`, no `#pragma` except as discussed text, no GNU statement expressions, no union type punning in "correct" code.
  - `#include` every header you use (MSVC does not include transitively): `<iostream>`, `<string>`, `<vector>`, `<memory>`, `<utility>`, `<algorithm>`, …
  - Do not use: `std::format`/`std::print` (not on GCC 11/12), `std::expected` in runnable code (C++23 — show it only in a fragment headed `// C++23: needs -std=c++23 or /std:c++latest — not runnable here`), the ranges library in questions, modules in runnable code (fragments only), taking the address of a standard-library function (e.g. `&std::free` — use a lambda/struct deleter).
  - Programs finish < 5 s, need no stdin, no files, no network, no command-line args.
  - Print `bool` as `0/1` or with `std::boolalpha` consistently; avoid floating output unless the value is exact in 6 significant digits (e.g. `2.5`, `4.6`).
  - Threads: `join()` before printing results; output only from one thread or under a mutex so order is deterministic.
- **`expected`** only when stdout is fully deterministic on all three compilers. **Never** give `expected` for a program
  containing UB, implementation-defined values (`sizeof(int)` is fine to *discuss*, not to expect except `sizeof(char)`/`sizeof('a')` in C++ = 1), addresses, capacities, move/copy counts during `vector` growth, or thread interleaving.
- **UB demos** are fragments or programs explicitly labelled `// UB — do not rely on output`; they never get `expected` and never appear as a "Try it" exercise whose goal is to match output.
- **Citations**: every factual claim cites `[S0xx]` from this collection. Things listed as flagged in
  `teaching_plan.md` → *Weak areas* get `[unsourced]` and are never tested. Our own framings that the
  sources call "our illustration" are fine — cite the source that states the underlying fact.
- **C→C++ contrast**: every theory section opens from the C habit the student already has, then shows the C++ idiom.
- **Difficulty**: d1 = recall/recognise; d2 = apply/trace/fix; d3 = design/explain trade-off or multi-step code.
- **Code exercise grading rubric** (default): 1 = compiles, correct output, uses the idiom asked for; 0.5 = correct output but keeps the C idiom or has a minor safety issue; 0 = doesn't compile / wrong / leaks / UB.
- **Lesson length**: ~36 min of reading + checks (≈ 5–6 sections of ~5 min); each theory section ends with a "▶ Check: see L##-Q#" pointer.

---

## L01 — From C to C++: what breaks, what's safer
- **File**: `L01-from-c-to-cpp.md` · **Subtopics**: ST01, ST02 · **Prerequisites**: none · **Day 1**
- **Objectives**
  1. Identify ≥ 4 constructs that compile as C but not as C++, or compile in both with different meaning (`void*` conversion, `sizeof 'a'`, `f()` vs `f(void)`, C++ keywords as identifiers, `const` linkage at namespace scope, jumping past initialisation).
  2. Port a C snippet to valid C++ using `static_cast` or a standard container instead of implicit `void*` conversion.
  3. Replace `#define` constants/function macros with `constexpr`, plain `enum` with `enum class`, `NULL`/`0` with `nullptr`.
  4. Explain what `{}`-initialisation rejects (narrowing) and use `auto` and range-for appropriately.
- **Theory sections**
  - `### C++ is not a superset of C` — S003 says the "superset" claim is false; S020 lists breakages. Cover: implicit `void*`→`T*` (C ok, C++ error) [S003, S001 CPL.1]; `sizeof('a')` is `sizeof(int)` in C, 1 in C++ [S003]; `void f();` means "unspecified args" in pre-C23 C, "no args" in C++ [S003]; `struct template { int new; };` [S020]; `switch` jumping past `int y = 2;` [S020]. Contrast: the student's mental model "C code is C++ code".
  - `### Same code, different meaning` — namespace-scope `const int N = 10;` has internal linkage in C++, external in C [S020]; `longjmp` skips destructors (preview, S020); `extern "C"` mentioned only as "see L13". Contrast: silent changes are worse than compile errors.
  - `### nullptr, {}-initialisation and narrowing` — `nullptr` vs `NULL`/`0` (ES.47) [S001]; overload `f(int)`/`f(char*)` and `f(0)` picks the int [S001]; `{}` rejects narrowing `int x{3.5};` [S001 ES.23, S032]. Contrast: C silently truncates.
  - `### constexpr instead of macros; enum class instead of enum` — `#define SIZE 10` → `constexpr int size = 10;` [S004]; function macros → `constexpr` functions (ES.31) [S001]; `enum class` scoped, no implicit int conversion (Enum.3) [S001]. Contrast: macros ignore scope and types.
  - `### auto and range-for` — `auto i = m.begin();` [S004]; index loop → `for (auto& x : v)` [S004]; range-for also works on C arrays (in scope, not after decay) [S004/S017 — cite S004 for range-for]. Contrast: `for (int i=0;i<n;++i)` with signed/unsigned mixing (ES.100) [S001].
  - Sidebar (no questions): compile with `-std=c++20 -Wall -Wextra -pedantic` [S019] — full tooling in L12.
- **Worked examples** (complete programs)
  1. *Porting a C snippet*: shows `malloc` result needing `static_cast<int*>` vs `std::vector<int>`; prints `sizeof('a')` and a sum. Comment shows the C version. `expected`: `sizeof('a') = 1` / `sum = 45` (vector 0..9).
  2. *Macro vs constexpr vs enum class*: `#define SQUARE(x) x*x`, `SQUARE(1+2)`; `constexpr int square(int x){return x*x;}`, `square(1+2)`; `enum class Color { Red, Green };` printed via `static_cast<int>`. `expected`: `macro: 5` / `constexpr: 9` / `green = 1`.
  3. *nullptr and overloads, brace-init*: `void f(int)` / `void f(char*)`; calls `f(0)` and `f(nullptr)`; `NULL` discussed only in a comment (its definition varies by compiler). A commented-out `int x{3.5};` line explains the error. `expected`: `f(int)` / `f(char*)`.
- **Misconceptions** (→ distractors): "C++ is a superset of C" [S003, S020]; "if it compiles as both it means the same" [S020]; "macros are the way to make constants" [S001]; "`NULL` and `nullptr` are interchangeable" [S001]; "brace-init is just style" (it rejects narrowing) [S001, S032]; "`longjmp` error handling is fine in C++" [S020].
- **Question budget**: checks **6** (ST01 ×3, ST02 ×3; ≥ 1 exercise; d1 ×3, d2 ×3). Quiz Q-L01 **7** (ST01 ×3, ST02 ×4; ≥ 1 exercise e.g. "rewrite this C fragment with macros/NULL/plain enum as modern C++ and print …"; d1 ×2, d2 ×4, d3 ×1).

## L02 — References & const-correctness
- **File**: `L02-references-const.md` · **Subtopics**: ST03 · **Prerequisites**: L01 · **Day 2**
- **Objectives**
  1. Contrast references and pointers (must be bound, cannot be reseated, no null reference, no arithmetic).
  2. Choose parameter forms: `T` (cheap value), `const T&` (read-only large), `T&` (out/in-out), `T*` (optional / nullable, non-owning).
  3. Read and write `const int*`, `int* const`, `const int&` correctly; apply "const by default".
  4. Explain when binding a temporary to `const T&` extends its lifetime and when it does not.
- **Theory sections**
  - `### A reference is the object` — alias semantics, not "a nicer pointer" [S002]; assignment through a reference assigns the referent (no reseating) [S002]; `T& r = *p;` with null `p` is already UB, compiler may delete later null checks [S002]. Contrast: C `swap(int*, int*)`.
  - `### Pointers or references in interfaces` — non-owning raw `T*`/`T&` (I.11, F.7, R.3) [S001]; use `T*` when "no object" is a valid input [S001/S002]; output parameters vs returning values. Contrast: C out-parameters everywhere.
  - `### const-correctness` — Con.1–Con.4: immutable by default, `const` reference/pointer parameters unless modified [S001]; pointer-to-const vs const pointer reading; `const` member functions previewed (full in L04). Contrast: C's `const` is often skipped; in C++ it is part of overloading and of the interface.
  - `### constexpr vs const` — Con.5: `constexpr` for compile-time values [S001]; `const` may be run-time.
  - `### Temporaries and lifetime extension` — `const std::string& s = std::string("abc") + "def";` OK; extension only on direct binding, not through member access/views (`auto& f = std::vector<int>{1,2}.front();` dangles) [S011]. Contrast: C has no temporaries with destructors.
  - `### Casting away const` — `const_cast` then modifying an originally-const object is UB (ES.50) [S001] (detail in L12).
- **Worked examples**
  1. *swap*: C pointer version vs C++ reference version, both called. `expected`: `a=2 b=1` (twice, labelled `C-style:` / `C++:`).
  2. *Read-only large parameter*: `double average(const std::vector<int>& v)`; attempt to modify inside is shown commented with the compile error explained. `expected`: `avg = 2.5` (values 1,2,3,4).
  3. *No reseating + lifetime extension*: `int a = 10, b = 20; int& r = a; r = b;` then prints `a` and `b`; `const std::string& s = std::string("abc") + "def";`. `expected`: `a=20 b=20` / `abcdef`.
- **Misconceptions**: "a reference is just a pointer with nicer syntax" [S002]; "references can be null" [S002]; "`r = b` makes `r` refer to `b`" [S002]; "a reference always keeps a temporary alive" [S011]; "`const_cast` is fine if I'm careful" [S001 ES.50]; "a raw pointer parameter means the callee owns it" [S001 R.3].
- **Question budget**: checks **5** (all ST03; ≥ 1 exercise; d1 ×2, d2 ×3). Quiz **6** (≥ 1 exercise e.g. convert a C out-parameter API to references/const&; d1 ×2, d2 ×3, d3 ×1).

## L03 — Overloading, default arguments & namespaces
- **File**: `L03-overloading-defaults-namespaces.md` · **Subtopics**: ST04 · **Prerequisites**: L01, L02 · **Day 3**
- **Objectives**
  1. Write overload sets and predict which overload is chosen (including ambiguity); know overloads cannot differ only by return type.
  2. Place default arguments correctly (declaration/header only, trailing parameters, not referring to other parameters) and predict calls.
  3. Replace C prefix naming and file-`static` with namespaces and unnamed namespaces; avoid `using namespace` in headers.
  4. Explain why overloaded functions need name mangling (bridge to `extern "C"` in L13).
- **Theory sections**
  - `### Overloading instead of name suffixes` — `add(int,int)`/`add(double,double)` [S017]; C's `abs/labs/fabs` style (our framing); not by return type only [S017]; ambiguity `foo(int=0)`/`foo(double=0.0)` + `foo()` [S022].
  - `### Default arguments` — trailing only, can't skip `f(1, ,3)` [S022]; put the default in the declaration (header), not repeated in the definition [S021, S022]; can be added in a later redeclaration [S021]; not part of the function type, lost through function pointers [S021]; cannot refer to other parameters [S021]. Note for later: virtual + defaults (L10).
  - `### Namespaces instead of prefixes` — `mylib_init()` → `mylib::init()` [S016]; `using` declarations vs directives; SF.7 no `using namespace` at global scope in headers [S001, S016].
  - `### Unnamed namespaces replace file-static` — internal linkage like C `static` [S016]; no unnamed namespaces in headers (SF.21) [S001]; inline namespaces for versioning [S016].
  - `### Why the linker sees different names` — overloads require distinct symbols; `extern "C"` functions cannot be overloaded [S012] (forward pointer to L13).
- **Worked examples**
  1. *Overload set*: `add(1,2)` and `add(1.2,3.4)`. `expected`: `3` / `4.6`.
  2. *Defaults*: header-style declaration `void print(int x, int y = 4);` then definition without default; `print(1); print(1, 9);`; plus `void f(int, int); void f(int, int = 7);` then `f(3)` printing its args. `expected`: `1 4` / `1 9` / `3 7`.
  3. *Namespaces*: `namespace mylib { void init(); }`, an unnamed-namespace counter incremented by a helper twice, `namespace lib { inline namespace v2 { … } namespace v1 { … } }` with `lib::f()`. `expected`: `init` / `v2` / `counter = 2`.
- **Misconceptions**: "overloads can differ only by return type" [S017]; "repeat the default in header and .cpp" [S021, S022]; "I can skip a middle argument" [S022]; "defaults are part of the signature / survive function pointers" [S021]; "`using namespace std;` in a header is harmless" [S016]; "unnamed namespace ≠ static" [S016].
- **Question budget**: checks **5** (ST04; ≥ 1 exercise; d1 ×2, d2 ×3). Quiz **6** (≥ 1 exercise e.g. convert `mylib_*` prefixed C API with a file-static helper into a namespace + unnamed namespace and print a result; d1 ×2, d2 ×3, d3 ×1).

## L04 — Classes, constructors/destructors & RAII
- **File**: `L04-classes-raii.md` · **Subtopics**: ST05 · **Prerequisites**: L01–L03 · **Day 4**
- **Objectives**
  1. Write a class with private data, constructor with member-initialiser list, `const` member functions and a destructor.
  2. Explain RAII and predict construction/destruction order including early return and exceptions.
  3. Rewrite C `goto cleanup` code as RAII.
  4. Apply `explicit` to single-argument constructors and explain the implicit-conversion bug it prevents.
- **Theory sections**
  - `### From struct + functions to a class` — invariants, access control, member functions; `const` member functions (Con.2) [S001]; `struct` vs `class` default access. Contrast: C `struct` + `init/destroy` functions.
  - `### Constructors, initialiser lists, explicit` — C.46 `explicit`: `String s = 10;` bug [S001]; don't `memset`/`memcpy` class objects (C.90) [S001].
  - `### Destructors and deterministic cleanup` — reverse order of construction, scope exit; destructors must not throw [S005, S006].
  - `### RAII: acquisition is initialisation` — definition [S006]; `goto cleanup` vs RAII; `std::lock_guard` example [S006]; RAII is for locks, files, sockets, threads, not only memory [S006]; `unique_ptr` member as preview [S004]. RAII handles exception paths, no `finally` needed [S005].
  - `### Prefer scoped objects` — R.5 prefer stack/member objects to heap [S001].
- **Worked examples**
  1. *Tracer*: class printing `acquire <name>` in ctor and `release <name>` in dtor; nested scopes. `expected`: `acquire A` / `acquire B` / `release B` / `release A`.
  2. *Buffer over malloc*: class owning a `malloc`ed buffer, freeing in dtor, copy deleted (`= delete`, explained fully in L05), `size() const`, `explicit Buffer(std::size_t)`. Early-return function shows no leak. `expected`: `size = 16` / `released`.
  3. *Exception path*: `Tracer r{"R"}; throw std::runtime_error("boom");` inside a try; catch prints message. `expected`: `acquire R` / `release R` / `caught: boom`.
- **Misconceptions**: "RAII is only about memory" [S006]; "C++ needs `finally`" [S005]; "destructors may report errors by throwing" [S005, S006]; "`memset` is a fine way to zero an object" [S001 C.90]; "single-arg ctors are harmless without `explicit`" [S001 C.46].
- **Question budget**: checks **5** (ST05; ≥ 1 exercise; d1 ×2, d2 ×3). Quiz **6** (≥ 1 exercise e.g. turn a C function with `goto cleanup` and two resources into RAII; one "trace the output" of ctor/dtor order; d1 ×2, d2 ×3, d3 ×1).

## L05 — Copy/move semantics & the rule of 0/3/5
- **File**: `L05-copy-move-rule-of-zero.md` · **Subtopics**: ST06 · **Prerequisites**: L04 · **Day 6**
- **Objectives**
  1. Explain why the implicit memberwise copy of a resource-owning class causes double free (the C struct-copy bug).
  2. Implement rule-of-three and rule-of-five members (copy-and-swap, `std::exchange`, `noexcept` move).
  3. Prefer the rule of zero by composing `std::string`/`std::vector`/`unique_ptr` members.
  4. Explain what `std::move` does (a cast to rvalue) and the state of a moved-from object.
- **Theory sections**
  - `### The shallow-copy bug, now with destructors` — S006, S017 (Auto_ptr1 double delete). Contrast: copying a C struct holding a `malloc` pointer.
  - `### Rule of three` — copy ctor, copy assignment (copy-and-swap), dtor [S006]; C.20/C.21 [S001].
  - `### Moves and rule of five` — rvalues, move ctor/assignment, `std::exchange(other.p, nullptr)`, `noexcept` [S006]; `std::move` is `static_cast<T&&>` [S031]; moved-from vector example [S031]; Auto_ptr2 move fix [S017].
  - `### Rule of zero` — members manage themselves [S006, S001 C.20]; declaring only a destructor suppresses implicit moves [S006].
  - `### Deleting and defaulting` — `= delete`, `= default`; polymorphic bases and slicing (preview of L10) [S006, S001 C.67].
- **Worked examples**
  1. *Shallow copy*: fragment labelled UB (double free) — no `expected`.
  2. *Rule-of-five `Str`*: copy ctor prints `copy`, move ctor prints `move`; `Str a("hi"); Str b = a; Str c = std::move(a);` then prints contents and whether `a` is empty. `expected`: `copy` / `move` / `b=hi c=hi a_empty=1`.
  3. *Rule of zero*: `struct Person { std::string name; std::vector<int> scores; };` copy, modify the copy, print both. `expected`: `Ann 3` / `Ann 4` (original scores size 3, copy after push_back 4).
- **Misconceptions**: "the compiler copy is fine for a struct holding a malloc'd pointer" [S006]; "declaring just a destructor is harmless" [S006]; "`std::move` moves something" [S031]; "a moved-from object is destroyed/unusable" [S031]; "copying a smart-pointer-like class with the default copy is safe" [S017]; "defaulting everything on a polymorphic base is safest" [S006].
- **Question budget**: checks **5** (ST06; ≥ 1 exercise; d1 ×1, d2 ×3, d3 ×1). Quiz **6** (≥ 1 exercise e.g. turn a rule-of-three class into rule of zero; one trace-the-output with copy/move prints that avoids elision ambiguity — use explicit `T b = a;` / `std::move`, never return-by-value; d1 ×2, d2 ×3, d3 ×1).

## L06 — Dynamic memory & smart pointers
- **File**: `L06-smart-pointers.md` · **Subtopics**: ST07 · **Prerequisites**: L04, L05 · **Day 8**
- **Objectives**
  1. Contrast `new`/`delete` with `malloc`/`free` (ctors/dtors, throwing `new`, `delete[]`, never mix, no `realloc`).
  2. Use `std::unique_ptr` (incl. `make_unique`, arrays, custom deleters for C resources) and transfer ownership with `std::move`.
  3. Use `shared_ptr` only for shared ownership and break cycles with `weak_ptr`.
  4. Choose smart-pointer vs raw-pointer/reference parameters per R.30–R.37.
- **Theory sections**
  - `### new/delete vs malloc/free` — `new` constructs and throws (no NULL check) [S002]; `delete[]` for arrays, mismatch UB even for `int` [S002, S001 ES.61]; `realloc` never on `new[]` memory [S002]; `delete nullptr` is fine [S002]; avoid `malloc`/`free` (R.10) [S001].
  - `### unique_ptr: one owner, zero surprise` — make_unique, move-only, `unique_ptr<T[]>` [S007, S004]; custom deleter for C resources (FILE*, malloc'd memory) [S007]; iterative destruction of long lists [S007].
  - `### shared_ptr and weak_ptr` — refcount, `make_shared`, only the count is thread-safe [S007]; two `shared_ptr` from one raw pointer = UB [S007]; cycles → `weak_ptr` (R.24) [S001].
  - `### Ownership in interfaces` — raw `T*`/`T&` non-owning, `unique_ptr<T>` by value = sink, `shared_ptr` by value = share (R.30–R.37, F.7) [S001]; `gsl::owner` for legacy code [S001].
  - `### No naked new` — ES.60/R.11 [S001]; `auto_ptr` removed in C++17 [S017].
- **Worked examples**
  1. *Ownership transfer*: `struct D` printing ctor/dtor; `auto p = std::make_unique<D>(); auto q = sink(std::move(p));` prints whether `p` is null. `expected`: `D ctor` / `p null: 1` / `D dtor`.
  2. *C memory with a deleter*: `struct FreeDeleter { void operator()(void* p) const { std::free(p); } };` `std::unique_ptr<int[], FreeDeleter>` over `std::malloc` of 4 ints filled 1..4. `expected`: `sum = 10`.
  3. *shared/weak*: print `use_count()` as copies are made/reset, then `weak_ptr::expired()`. `expected`: `count=1` / `count=2` / `count=1` / `expired=1` (writer must design the sequence to give exactly this).
- **Misconceptions**: "I must check `new` for NULL" [S002]; "`delete` vs `delete[]` doesn't matter for int" [S002]; "default deleter is fine for malloc'd memory" [S007]; "`unique_ptr<int>` works for `new int[n]`" [S007]; "`shared_ptr` makes the object thread-safe" [S007]; "pass `shared_ptr` everywhere to be safe" [S001]; "two shared_ptrs from the same raw pointer are fine" [S007]. Do not claim `unique_ptr` is pointer-sized (flagged).
- **Question budget**: checks **5** (ST07; ≥ 1 exercise; d1 ×2, d2 ×3). Quiz **6** (≥ 1 exercise e.g. replace `malloc`/`free` + early-return leak with `unique_ptr`/`vector`; one "which parameter type expresses …" mcq; d1 ×2, d2 ×3, d3 ×1).

## L07 — Strings, containers & span
- **File**: `L07-strings-containers-span.md` · **Subtopics**: ST08, ST09 · **Prerequisites**: L02, L04, L06 · **Day 9**
- **Objectives**
  1. Replace `char*`/`strcpy`/`strcat` code with `std::string`, and pass C strings to C APIs via `c_str()` (ST08).
  2. Use `std::string_view` for read-only parameters and identify dangling views and non-NUL-terminated `data()` (ST08).
  3. Choose a container (`vector`, `array`, `map`, `unordered_map`) and pass contiguous data as `std::span` or `data()/size()` (ST09).
  4. Predict iterator/pointer invalidation after `push_back` and relate it to `realloc` (ST09).
  5. Iterate maps with structured bindings and use `if` with initializer (ST09).
- **Theory sections**
  - `### std::string replaces char buffers` — value semantics, size, `+`, `==`, `c_str()` for C APIs [S004, S008]. Keep the API minimal (flagged thin).
  - `### string_view: a non-owning (pointer, length)` — read-only param type [S008]; not NUL-terminated [S008]; dangling from temporaries `std::string_view bad{"tmp"s};` [S008, S011]. Contrast: `const char*` into a freed buffer.
  - `### Containers: vector first` — stop using C arrays, `data()` for legacy APIs [S004]; `std::array` for fixed size; `map` default, `unordered_map` as optimisation, average vs worst-case O(1) [S004, S008]; container thread-safety is limited [S008].
  - `### Invalidation = realloc in disguise` — pointers/iterators into a vector after `push_back` [S008, S001 ES.65].
  - `### span: pointer + count done right` — P.6 pass count with pointer; `std::span<const int>` [S001, S008]; brief mention that ranges exist (no questions).
  - `### Structured bindings & if-with-initializer` — `for (const auto& [k, v] : m)`; `if (auto [it, ok] = s.insert(x); ok)`; `auto [a,b] = s` copies unless `auto&` [S016].
- **Worked examples**
  1. *Strings*: build `"hello, world"` by concatenation, print with size, compare with `==`, pass `c_str()` to `std::strlen`. `expected`: `hello, world (12)` / `equal` / `12`.
  2. *string_view*: `std::string_view first_word(std::string_view s)` called with a literal and a `std::string`; dangling case only in a comment. `expected`: `first word: hello` / `first word: alpha`.
  3. *Containers*: C-style `int sum_c(const int* p, std::size_t n)` called with `v.data(), v.size()`; `int sum_span(std::span<const int>)`; `std::map<std::string,int>` printed with structured bindings; `std::set` insert duplicate with if-init. `expected`: `sum=15 span_sum=15` / `ann 31` / `bob 27` / `inserted: 0`.
- **Misconceptions**: "`string_view::data()` is a C string" [S008]; "a `string_view` keeps its string alive" [S008]; "pointers into a vector stay valid after `push_back`" [S008]; "`unordered_map` is always O(1)" [S008]; "STL containers are thread-safe" [S008]; "raw arrays are faster than vector" [S004]; "`auto [a,b] = s;` binds references to s's members" [S016].
- **Question budget**: checks **6** (ST08 ×3, ST09 ×3; ≥ 1 exercise; d1 ×2, d2 ×4). Quiz **7** (ST08 ×3, ST09 ×4; ≥ 1 exercise e.g. rewrite a `strcpy`/`strcat` + `int arr[], n` function using `std::string` and `std::span`; d1 ×2, d2 ×4, d3 ×1).

## L08 — Algorithms, lambdas & operator overloading
- **File**: `L08-algorithms-lambdas-operators.md` · **Subtopics**: ST10 · **Prerequisites**: L03, L07 · **Day 10**
- **Objectives**
  1. Replace hand-written loops and `qsort` with `std::sort`, `std::find_if`, `std::count_if` using lambdas.
  2. Choose captures (`[=]`, `[&]`, init-capture) and identify dangling captures; know which lambdas convert to C function pointers.
  3. Write a function object with `operator()` and explain lambdas as compiler-generated classes.
  4. Overload arithmetic, comparison and `<<` operators following conventions; know the limits (no new operators, `&&` doesn't short-circuit).
- **Theory sections**
  - `### Iterators and algorithms` — begin/end pairs; `find_if` with lambda predicate [S004]; algorithms over raw loops; iterators share pointer-like semantics and invalidation [S008].
  - `### Lambdas are objects` — syntax, captures, `mutable`, init-capture example [S009]; not heap-allocated by themselves [S009] (`std::function` allocation is flagged — don't test); C++20 deprecation of implicit `this` capture via `[=]` [S009].
  - `### Lambdas and C callbacks` — only captureless lambdas convert to function pointers; `qsort` with lambda, subtraction comparator overflow [S009]; lambdas vs function pointers [S004]; `qsort`'s `void*` vs typed `std::sort` (inlinable) [S010 framing].
  - `### Function objects` — `struct Linear { double operator()(double) const; }` [S009].
  - `### Operator overloading` — canonical forms, `*=` then `*` in terms of it, `==`/`!=`, `<<` as non-member [S009]; overloaded `&&`/`||` lose short-circuit; no new operators; prefix vs postfix `++` [S009]. Contrast: C `fraction_mul(&a, &b)`.
- **Worked examples**
  1. *qsort vs std::sort*: sort `{5,3,8,1,2}` both ways, then `find_if` first > 4 and `count_if` even. `expected`: `1 2 3 5 8` (once per method, labelled `qsort:`/`std::sort:`) / `first > 4: 5` / `count even: 2`.
  2. *Captures*: S009 init-capture `int x = 4; auto y = [&r = x, x = x + 1]() -> int { r += 2; return x * x; }();`. `expected`: `x=6 y=25`.
  3. *Fraction + function object*: `Fraction{1,2} * Fraction{3,4}` printed via `operator<<`, `==` using cross-multiplication with `Fraction{6,16}`, `Linear f{2,1}; f(1)`. `expected`: `3/8` / `equal: 1` / `3`.
- **Misconceptions**: "lambdas are heap-allocated closures" [S009]; "any lambda can be passed as a C function pointer" [S009]; "`[=]` copies the members" [S009]; "overloaded `&&` short-circuits" [S009]; "I can define `operator**`" [S009]; "function pointers are the natural way to pass behaviour" [S004]; "postfix and prefix ++ cost the same" [S009].
- **Question budget**: checks **6** (ST10; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (≥ 2 exercises: one algorithm+lambda rewrite of a C loop, one operator overload; one trace-the-output of a `mutable`/capture lambda; d1 ×2, d2 ×4, d3 ×1).

## L09 — Templates & concepts
- **File**: `L09-templates-concepts.md` · **Subtopics**: ST11 · **Prerequisites**: L03, L08 · **Day 12**
- **Objectives**
  1. Replace function-like macros and `void*` generic code with function templates; predict deduced template arguments.
  2. Write a class template and explain lazy instantiation and why templates live in headers.
  3. Constrain templates with standard concepts and a custom `concept` with a requires-expression.
  4. Explain why an explicit specialization is not an overload.
- **Theory sections**
  - `### From MAX() to max<T>` — double evaluation & type blindness of macros vs single evaluation and type checking [S022]; templates are not macros [S010, S022]; `typename` vs `class` [S022].
  - `### Deduction and instantiation` — `f(7)` → `f<int>`, explicit args `convert<int>(d)` [S023]; one instantiation per distinct argument set [S023].
  - `### Class templates` — lazy member instantiation [S023]; CTAD mentioned briefly [S023]; definitions must be visible → headers, or `extern template`/explicit instantiation [S023, S013] (detail in L13).
  - `### Specializations vs overloads` — the `f(T*)` vs `f<int*>` surprise [S023].
  - `### Concepts` — named requirements checked at compile time only [S010]; `std::totally_ordered`; custom concept with requires-expression (`Hashable`) [S010]; constraint-based overload selection [S010]; parenthesise non-primary requires expressions [S010]; `qsort(void*,…)` → `sort(std::span<T>)` bridge [S010]; naming T.* rules [S001].
- **Worked examples**
  1. *Macro vs template*: `#define MAX(a,b) ((a)>(b)?(a):(b))` with `i++` vs `template<typename T> T max_of(T a, T b)`. `expected`: `macro: result=2 i=3` / `template: result=1 j=2`.
  2. *Class template Stack<T>*: push/pop for `int` and `std::string`. `expected`: writer-defined, deterministic (e.g. `3 2 1` / `world hello`).
  3. *Concepts*: `template<std::totally_ordered T> void sort_span(std::span<T>)` using `std::sort`, plus a custom `concept Shape = requires(const T& t){ { t.area() } -> std::convertible_to<double>; };` (use integral areas to keep output exact); commented-out bad call with the compile error explained. `expected`: `1 2 3` / `apple banana cherry` / `area: 6`.
- **Misconceptions**: "templates are just macros" [S010, S022]; "`class T` means T must be a class" [S022]; "declare in .h, define in .cpp like normal functions" [S023]; "every member must compile for every T" [S023]; "an explicit specialization is an overload" [S023]; "concepts add runtime checks" [S010]; "templates bloat code automatically" [S023].
- **Question budget**: checks **6** (ST11; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (≥ 1 exercise e.g. turn a `void*`+size generic C function into a constrained template; one "which overload/instantiation is called" question; d1 ×2, d2 ×4, d3 ×1).

## L10 — Inheritance, virtual functions & vtables
- **File**: `L10-inheritance-virtual-vtables.md` · **Subtopics**: ST12 · **Prerequisites**: L04–L06 · **Day 13**
- **Objectives**
  1. Map a C ops-table (`struct ops { void (*f)(void*); }` + vtable pointer) onto a C++ abstract base with virtual functions.
  2. Use `override`/`final` and pure virtual functions; explain what the compiler checks that C cannot.
  3. Give a polymorphic base a virtual (or protected non-virtual) destructor and explain the leak/UB otherwise.
  4. Predict slicing and default-argument behaviour on virtual calls.
  5. Explain qualitatively when a virtual call can be devirtualized (`final`, known dynamic type).
- **Theory sections**
  - `### The vtable you already wrote in C` — per-object function pointers vs shared vtable pointer [S028]; one vptr per object, table per class [S028, S017]; vtable layout trace for Base/D1/D2 [S017]. Cost: small indirect call; note S002 vs S017 count difference without testing it.
  - `### virtual, override, final, = 0` — C.128 silent mismatch caught by `override` [S001]; abstract classes can't be instantiated (C has NULL entries failing at run time) [S028, S002].
  - `### Virtual destructors` — C.35/C.127 [S001]; delete through `unique_ptr<Base>`.
  - `### Slicing and copying polymorphic objects` — ES.63, C.67 clone [S001]; pass by reference/pointer.
  - `### Default arguments on virtual functions` — static type's default is used [S021].
  - `### Devirtualization and final` — direct calls when dynamic type is known; `final` enables inlining [S029]; behaviour varies by compiler, unnamed namespaces may help on GCC [S030, rated C — say "may"]; `-Wsuggest-final-types` [S032]. No numbers.
- **Worked examples**
  1. *C ops table vs virtual*: C-style `struct AnimalVtbl`/`struct Animal` with function pointers, then `struct Animal { virtual std::string speak() const = 0; virtual ~Animal() = default; }` with Dog/Cat in a `std::vector<std::unique_ptr<Animal>>`. `expected`: `C: woof` / `C: meow` / `C++: woof` / `C++: meow`.
  2. *Virtual destructor*: `Base` with virtual dtor printing; `std::unique_ptr<Base> p = std::make_unique<Derived>();` going out of scope. `expected`: `~Derived` / `~Base`. A comment explains what goes wrong without `virtual` (UB — no expected).
  3. *Slicing & default args*: `struct Base { virtual void f(int a = 7); virtual std::string name() const; }`, Derived overrides `f(int a)` printing `Derived::f(<a>)`; `Base& b = d; b.f();`; `describe_by_ref(const Base&)` vs `describe_by_value(Base)`. `expected`: `Derived::f(7)` / `by ref: Derived` / `by value: Base`.
- **Misconceptions**: "virtual functions are magic/slow" [S028, S017]; "each object stores all method pointers" [S028]; "C ops tables are just as safe" [S028]; "every virtual call pays the vtable cost" [S029]; "`final` is only documentation" [S029]; "overriders use their own default argument via base reference" [S021]; "a mistyped override is a compile error without `override`" [S001].
- **Question budget**: checks **6** (ST12; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (≥ 1 exercise e.g. convert a C `file_operations`-style struct to an abstract base + two implementations [S028 idea]; one trace question on slicing/defaults; d1 ×2, d2 ×4, d3 ×1).

## L11 — Error handling: exceptions, error codes, optional/variant/expected
- **File**: `L11-error-handling.md` · **Subtopics**: ST13 · **Prerequisites**: L04, L09 · **Day 15**
- **Objectives**
  1. Throw purpose-designed exception types and catch by reference; explain how RAII makes unwinding leak-free.
  2. Distinguish errors (throw / return error) from bugs (`assert`) and from normal control flow.
  3. Use `std::optional` for "maybe a value", `std::variant` + `std::visit` instead of tagged unions, and describe `std::expected` (C++23) for "value or reason".
  4. Justify an error-handling policy for a given context (exceptions vs value-based vs error codes), citing both sides.
- **Theory sections**
  - `### What C does and what goes wrong` — return codes + `errno`-like globals, unchecked [S005]; `longjmp` skips destructors [S020].
  - `### Exceptions the modern way` — throw when a function can't do its job (E.2), not for control flow (E.3), RAII (E.6), purpose-designed types (E.14) [S001]; catch by reference, destructors don't throw, near-zero cost non-throwing path, `assert` for bugs [S005]; `noexcept` on moves (link L05) [S006].
  - `### optional and variant` — inline storage, `value_or`, `*opt` UB vs `value()` throws [S027]; tagged-union → variant + visit, `bad_variant_access`, string-literal-picks-`const void*` surprise [S027].
  - `### expected (C++23)` — value or error, `*e` UB on error, `value()` throws, `optional` can't say why [S014]. Non-runnable fragment of `parse_number` [S014].
  - `### Choosing a policy` — the documented conflict: S004/S005 exceptions-first vs S001 E.25–E.28 + S014/S027 no-exception/value-based. Present criteria (expected vs exceptional failure, real-time/embedded, boundary with C code). Questions must reward justification.
- **Worked examples**
  1. *Exceptions + RAII*: `int parse_int(const std::string&)` throwing `std::invalid_argument` (implement with manual digit check, not `std::stoi`, for exact messages); a Tracer in scope shows cleanup. `expected`: `42` / `release T` / `error: not a number: abc` (writer fixes exact order and states it).
  2. *optional & variant*: `std::optional<std::size_t> find_index(...)` with `value_or`; `using Shape = std::variant<Rect, Square>` with `std::visit` printing integer areas. `expected`: `index: 2` / `missing -> -1` / `area 12` / `area 9`.
  3. *expected fragment* (C++23, not runnable) next to its C contrast `int parse(const char**, double*)`.
- **Misconceptions**: "exceptions are always slow" [S005]; "use exceptions for bugs like null deref" [S005]; "catch by value" [S005]; "throwing from a destructor is fine" [S005, S006]; "use exceptions for normal control flow" [S001 E.3]; "`*opt`/`*e` checks for emptiness" [S027, S014]; "`optional` can tell me why" [S014, S027]; "`expected` replaces exceptions everywhere" [S014]; "unions are fine for variant data" [S004].
- **Question budget**: checks **5** (ST13; ≥ 1 exercise; d1 ×2, d2 ×2, d3 ×1). Quiz **7** (≥ 1 exercise e.g. replace a C tagged union with `std::variant` + `std::visit`, or a sentinel-returning search with `std::optional`; ≥ 1 `explain` on policy choice; d1 ×2, d2 ×4, d3 ×1).

## L12 — Casts, undefined behaviour, aliasing & detection tools
- **File**: `L12-casts-ub-aliasing-tools.md` · **Subtopics**: ST14, ST15 · **Prerequisites**: L02, L06, L07, L10 · **Day 16**
- **Objectives**
  1. Pick the right named cast (`static_cast`, `dynamic_cast`, `const_cast`, `reinterpret_cast`) and explain what a C-style cast may silently become (ST14).
  2. Use `dynamic_cast` with pointers/references and predict `nullptr`/`std::bad_cast` (ST14).
  3. Identify strict-aliasing and union type-punning UB and replace it with `std::memcpy` or `std::bit_cast` (ST15).
  4. Identify lifetime bugs (dangling views/references, invalidated pointers, storage reuse) (ST15).
  5. Configure a debug build with warnings and ASan/UBSan and interpret what they can and cannot find (ST15).
- **Theory sections**
  - `### Why C casts are dangerous in C++` — a C cast may become `const_cast`/`static_cast`/`reinterpret_cast` combos [S031]; ES.48/ES.49 [S001]; `B*`→unrelated `D*` compiles with C cast, `static_cast` refuses [S001]; `-Wold-style-cast` not in `-Wall -Wextra` [S032]; most vexing parse aside [S031] (optional).
  - `### The four named casts` — `static_cast` (void* from C APIs, numeric, unchecked downcast — UB if wrong [S031]); `dynamic_cast` (polymorphic types, `nullptr` vs `bad_cast`) [S031]; `const_cast` (ES.50, removing ok, modifying originally-const UB) [S001, S031]; `reinterpret_cast` (cannot remove const) [S011].
  - `### Strict aliasing and type punning` — `float*`→`int*` reads UB; `char`/`unsigned char`/`std::byte` may alias; union punning UB in C++ [S011]; `memcpy`/`std::bit_cast` [S011]; `-Wstrict-aliasing` heuristic [S019].
  - `### Object lifetime` — malloc'd memory is not automatically an object (C++20 implicit lifetime for some types) [S011]; storage reuse example [S011]; dangling refs/views (recap L02/L07) [S011, S008]; ES.65 [S001].
  - `### Finding UB: warnings and sanitizers` — `-Wall` is not all; baseline flags incl. `-Wconversion -Wsign-conversion -Wshadow` [S019]; VLAs flagged by `-Wpedantic` [S019]; ASan/UBSan usage, must link with the flag, test-only, don't find everything, UBSan continues by default [S018]; TSan preview (L14) [S025]; MSVC/clang-tidy one **[unsourced]** sentence, untested.
- **Worked examples**
  1. *Named casts*: `static_cast<int*>(std::malloc(...))` (freed), `dynamic_cast<Derived*>` on `Base*` pointing to Base vs Derived, `dynamic_cast<Derived&>` caught `std::bad_cast`, `const_cast` on a non-const object accessed through `const int&`. `expected`: `malloc ok` / `b1: null` / `b2: Derived` / `bad_cast caught` / `n = 6`.
  2. *Float bits*: `float f = 1.0f;` → `std::uint32_t` via `std::memcpy` and `std::bit_cast`, printed hex (`std::hex`). `expected`: `3f800000` / `3f800000`. Commented UB line `*reinterpret_cast<std::uint32_t*>(&f)`.
  3. *Invalidation fixed + sanitizer build*: keep an index instead of `int*` across `push_back`. `expected`: `value: 10`. Followed by shell fragment (not runnable) `clang++ -std=c++20 -g -O1 -fno-omit-frame-pointer -fsanitize=address,undefined -Wall -Wextra` and the S018 heap-use-after-free snippet as a non-runnable illustration.
- **Misconceptions**: "a C-style cast in C++ is just a static_cast" [S031]; "`static_cast` checks downcasts" [S031]; "`dynamic_cast` works on any class" [S031]; "casting away const is OK if I don't write / if I'm careful" [S031, S001]; "`reinterpret_cast` can strip const" [S011]; "union punning works as in C" [S011]; "no warning means no aliasing bug" [S019]; "`-Wall` enables all warnings" [S019]; "sanitizers find all UB" [S018]; "compile-only flag is enough" [S018]; "if GCC compiles my VLA it's valid C++" [S019].
- **Question budget**: checks **6** (ST14 ×3, ST15 ×3; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (ST14 ×3, ST15 ×4; ≥ 1 exercise e.g. replace a pointer-cast type pun with `std::bit_cast`/`memcpy` and print the bits, or replace C casts in a snippet; d1 ×2, d2 ×4, d3 ×1).

## L13 — Compilation model & interoperating with C
- **File**: `L13-compilation-model-c-interop.md` · **Subtopics**: ST16 · **Prerequisites**: L03, L09 · **Day 17**
- **Objectives**
  1. Decide what may go in a header (class definitions, inline functions, templates, `inline`/`constexpr` variables) vs a .cpp, and explain ODR violations (incl. silent NDR ones).
  2. Write a dual-use C/C++ header with `#ifdef __cplusplus extern "C"` and explain why missing `extern "C"` gives a link error.
  3. Expose C++ functionality to C via `extern "C"` wrappers (member functions, overloads) and wrap C APIs in RAII C++.
  4. Describe what C++20 modules change (no macro export, `export module`, `import`) and what they don't (namespaces).
- **Theory sections**
  - `### Translation units, declarations, definitions, ODR` — same as C for functions [S013]; classes/inline/templates may repeat if identical [S013]; silent ODR violation with two different `struct S` [S013]; unnamed namespace fix [S013, S016]; `const` at namespace scope internal (recap S020).
  - `### What goes in headers` — SF.2, SF.7, SF.8 include guards (`#pragma once` non-standard) [S001]; templates need visible definitions, `extern template` [S023]; default args in the header declaration [S021]; `static const` member odr-use, C++17 `inline`/`constexpr` [S013].
  - `### extern "C": linkage, not language` — what it changes (name mangling, no overloading, namespace doesn't change the symbol, no new scope) [S012]; dual-use header [S002, S012]; missing → link error [S002].
  - `### Calling C++ from C and C from C++` — wrappers `call_C_f(C* p, int i)`, `print_i/print_d` [S002]; CPL.3 wrap C interfaces [S001]; RAII wrappers with `unique_ptr` deleter [S007]; captureless lambda as C callback [S009]; `Derived*`→`void*`→`Base*` pitfall [S002].
  - `### Caution box [unsourced]` — struct layout/standard-layout, exceptions must not propagate through C frames: flagged, not tested.
  - `### Modules (C++20)` — `export module`, `import`, macros not exported by named modules, global module fragment for legacy headers, orthogonal to namespaces [S013]. Fragments only.
- **Worked examples**
  1. *Dual-use header + extern "C" in one file*: an `extern "C"` block declaring/defining `int c_add(int,int)` and a C-style `void run_callback(void (*cb)(int), int)`, called with a captureless lambda. Header form shown as a separate fragment. `expected`: `c_add: 5` / `callback: 7`.
  2. *Wrapping a C API in RAII*: simulated C library in an `extern "C"` block (`c_handle* c_open(); int c_use(c_handle*); void c_close(c_handle*)` printing), wrapped in `std::unique_ptr<c_handle, Closer>`. `expected`: `open` / `use 1` / `close`.
  3. *ODR-friendly constants*: `struct Config { static constexpr int max = 8; };` passed to `void show(const int&)`; `inline constexpr` variable; plus non-runnable two-file fragments for the silent ODR violation and a module (`export module A;` / `import A;`). `expected`: `max = 8` / `limit = 64`.
- **Misconceptions**: "`extern "C"` compiles code as C" [S012]; "`extern "C"` functions can be overloaded" [S012]; "a namespace gives an extern "C" function a distinct symbol" [S012, S016]; "missing `extern "C"` is a compile error" [S002]; "class definitions in headers violate ODR" [S013]; "the linker always catches mismatched definitions" [S013]; "put template definitions in .cpp" [S023]; "`import` exports macros like `#include`" [S013]; "modules replace namespaces" [S013].
- **Question budget**: checks **6** (ST16; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (≥ 1 exercise e.g. write an `extern "C"` wrapper around an overloaded C++ function or an RAII wrapper over a simulated C handle; d1 ×2, d2 ×4, d3 ×1). No question on struct layout/ABI.

## L14 — Concurrency basics: from pthreads to std::thread
- **File**: `L14-concurrency.md` · **Subtopics**: ST17 · **Prerequisites**: L04, L06, L08 · **Day 19**
- **Objectives**
  1. Translate pthread create/join, mutex lock/unlock, condition waits, once and TLS into `std::thread`/`jthread`, `std::mutex` + `lock_guard`/`scoped_lock`, `condition_variable` with a predicate, `call_once`, `thread_local`.
  2. Explain why a joinable `std::thread` destructor calls `std::terminate` and how `jthread` with `stop_token` gives cooperative cancellation.
  3. Use `std::atomic` instead of `volatile`; explain that atomics don't make multi-variable updates atomic.
  4. Avoid lock-order deadlocks with `std::scoped_lock` and find races with ThreadSanitizer.
- **Theory sections**
  - `### pthreads → std mapping` — the S024 table (cite S024, S015, S026); `std::thread` starts on construction; on POSIX it wraps pthreads [S026]; attributes (stack size, priority) only via `native_handle()`/platform APIs [S024, S026].
  - `### Joining, detaching, jthread` — joinable destruction → terminate [S024]; prefer join, don't detach (CP.25/26) [S001]; `jthread` + `stop_token` [S015]; exceptions in a thread terminate, use `std::async`/future to transport [S024].
  - `### Mutexes with RAII` — no bare lock/unlock (CP.20) [S001]; `lock_guard`, `unique_lock`, `scoped_lock` for several mutexes (CP.21) [S001, S006]; `shared_mutex` [S024].
  - `### Condition variables` — predicate wait (spurious wakeups), modify the flag under the mutex even if atomic [S024].
  - `### Atomics, volatile and data races` — data race = UB; `volatile` is not synchronisation (CP.8) [S001]; `std::atomic<int>` per-object atomicity [S015]; `shared_ptr` count only (recap) [S007].
  - `### Finding races: TSan` — `-fsanitize=thread`, no crash ≠ no race, only executed paths, uninstrumented libs [S025]; ASan/TSan can't be combined (flagged "corroborate" — mention as **[unsourced]**, untested).
- **Worked examples**
  1. *pthread → std::thread + mutex*: two threads each increment a shared counter 100000 times under `std::lock_guard`; joined. `expected`: `counter = 200000`.
  2. *Condition-variable hand-off* (S024): worker waits with predicate, prints `worker processing`, sets `processed`; main waits and prints. `expected`: `worker processing` / `main: processed`.
  3. *atomic vs volatile + scoped_lock*: 4 threads × 1000 increments of `std::atomic<int>`; a `std::scoped_lock lk(m1, m2)` transfer between two balances; `volatile` version only in a comment (UB). `expected`: `atomic = 4000` / `a=70 b=30` (writer fixes values).
  - Optional fragment: `std::jthread` with `stop_token` printing only `stopped` (deterministic).
- **Misconceptions**: "a `std::thread` needs `start()`" [S024]; "letting a thread go out of scope is like detaching" [S024]; "exceptions propagate to `join()`" [S024]; "`wait` without predicate is fine if I notify correctly" [S024]; "if the flag is atomic I can set it without the mutex" [S024]; "`volatile` makes it thread-safe" [S001, S025]; "atomics make multi-variable updates atomic" [S015]; "no crash means no race" [S025]; "std::thread lets me set stack size" [S026]; "`pthread_cancel` has a std equivalent" [S026].
- **Question budget**: checks **6** (ST17; ≥ 1 exercise; d1 ×2, d2 ×3, d3 ×1). Quiz **7** (≥ 1 exercise e.g. port a pthread program with `pthread_mutex_lock/unlock` to `std::thread` + `lock_guard` printing a deterministic total; ≥ 1 mapping question; d1 ×2, d2 ×4, d3 ×1).

---

## Review exams
All reviews: questions per subtopic as listed; ≥ 2 code exercises; ≤ 40 % mcq; difficulty ≈ 30 % d1 / 50 % d2 / 20 % d3;
new items only (no copies of lesson/quiz questions); cumulative items should mix concepts across lessons
(e.g. RAII + smart pointers + exceptions in one exercise).

### W1-review — day 7 — `exams/W1-review.md` — 16 questions
| Subtopic | Weight | Questions |
|---|---|---|
| ST01 | 2 | 2 |
| ST02 | 3 | 3 |
| ST03 | 3 | 3 |
| ST04 | 2 | 2 |
| ST05 | 3 | 3 |
| ST06 | 3 | 3 |
Code exercises ≥ 2 (suggested: port a short C module using macros, `NULL`, prefixes and `goto cleanup` into C++ with `constexpr`, namespaces and an RAII class [ST05]; implement rule of five or convert to rule of zero [ST06]).

### W2-review — day 14 — `exams/W2-review.md` — 20 questions
| Subtopic | Weight | Questions |
|---|---|---|
| ST07 | 3 | 3 |
| ST08 | 2 | 2 |
| ST09 | 3 | 3 |
| ST10 | 3 | 3 |
| ST11 | 3 | 3 |
| ST12 | 3 | 3 |
| ST02 (cumulative) | 3 | 1 |
| ST03 (cumulative) | 3 | 1 |
| ST06 (cumulative) | 3 | 1 |
Code exercises ≥ 3 (suggested: polymorphic container `vector<unique_ptr<Base>>` [ST12]; constrained template + lambda [ST11 or ST10]; `string_view`/`span` function [ST08/ST09]).

### W3-review — day 20 — `exams/W3-review.md` — 20 questions
| Subtopic | Weight | Questions |
|---|---|---|
| ST13 | 3 | 4 |
| ST14 | 2 | 3 |
| ST15 | 3 | 4 |
| ST16 | 2 | 3 |
| ST17 | 2 | 3 |
| ST07 (cumulative) | 3 | 1 |
| ST10 (cumulative) | 3 | 1 |
| ST12 (cumulative) | 3 | 1 |
Code exercises ≥ 3 (suggested: `std::optional`/`variant` error path [ST13]; `bit_cast`/named-cast fix [ST14/ST15]; mutex/atomic counter port from pthreads [ST17]).

### Final — day 21 — `exams/final.md` — 35 questions
Every subtopic 2 questions, ST07 3 (= 35). Difficulty: 10 × d1, 18 × d2, 7 × d3. ≥ 5 code exercises spread over
different subtopics (suggested: ST05/ST06 RAII class, ST07 ownership, ST10 algorithm+lambda, ST12 polymorphism,
ST17 threads). ≤ 14 mcq. Include ≥ 3 `explain` items requiring C→C++ contrast (e.g. ST13 policy choice,
ST15 why union punning is UB in C++, ST16 what `extern "C"` does and doesn't do).

| Subtopic | ST01 | ST02 | ST03 | ST04 | ST05 | ST06 | ST07 | ST08 | ST09 | ST10 | ST11 | ST12 | ST13 | ST14 | ST15 | ST16 | ST17 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Final q | 2 | 2 | 2 | 2 | 2 | 2 | 3 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 |

---

## Question totals per subtopic (planned)
| Subtopic | Lesson checks | Quiz | W1 | W2 | W3 | Final | **Total** |
|---|---|---|---|---|---|---|---|
| ST01 | 3 | 3 | 2 | – | – | 2 | **10** |
| ST02 | 3 | 4 | 3 | 1 | – | 2 | **13** |
| ST03 | 5 | 6 | 3 | 1 | – | 2 | **17** |
| ST04 | 5 | 6 | 2 | – | – | 2 | **15** |
| ST05 | 5 | 6 | 3 | – | – | 2 | **16** |
| ST06 | 5 | 6 | 3 | 1 | – | 2 | **17** |
| ST07 | 5 | 6 | – | 3 | 1 | 3 | **18** |
| ST08 | 3 | 3 | – | 2 | – | 2 | **10** |
| ST09 | 3 | 4 | – | 3 | – | 2 | **12** |
| ST10 | 6 | 7 | – | 3 | 1 | 2 | **19** |
| ST11 | 6 | 7 | – | 3 | – | 2 | **18** |
| ST12 | 6 | 7 | – | 3 | 1 | 2 | **19** |
| ST13 | 5 | 7 | – | – | 4 | 2 | **18** |
| ST14 | 3 | 3 | – | – | 3 | 2 | **11** |
| ST15 | 3 | 4 | – | – | 4 | 2 | **13** |
| ST16 | 6 | 7 | – | – | 3 | 2 | **18** |
| ST17 | 6 | 7 | – | – | 3 | 2 | **18** |
| **Sum** | 78 | 93 | 16 | 20 | 20 | 35 | **262** |

Every subtopic has ≥ 10 distinct questions (minimum required: 8). Code exercises planned: ≥ 14 in checks,
≥ 15 in quizzes, ≥ 8 in reviews, ≥ 5 in the final.
