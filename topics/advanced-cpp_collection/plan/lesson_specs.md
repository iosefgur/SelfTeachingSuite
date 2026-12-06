# Lesson specs: Advanced C++ (advanced-cpp)

Writer briefs for every lesson (L01–L11) and exam file, plus the question budget per subtopic. Writers load the
`curriculum-design` skill and use its lesson/exam templates exactly. Schedule and goals: `teaching_plan.md`;
subtopics, weights and prerequisites: `subtopics.json` (`ST## = D##`).

## Binding rules for every file
1. **Toolchain.** Every `cpp` block with `main` and every `solution` compiles warning-free with MSVC
   `/std:c++20 /W4 /EHsc /permissive-` and is portable C++20 (no MSVC extensions, no `<bits/...>`). Programs finish
   in < 1 s. Run `python -m apps.studyapp validate --topic advanced-cpp --files <your files> --run-code` and fix
   every PROBLEM before handing back.
2. **C++23 = preview only.** `std::generator`, `std::ranges::to`, `views::zip/enumerate/chunk/slide/join_with`,
   `std::expected`, `std::move_only_function`, deducing `this`, `std::print` appear only in `text` blocks or
   fragments marked `// C++23 preview, not compiled`. Never in questions' `starter`/`solution`/`expected`, never
   the subject of a graded item beyond "which standard adds X / why would you want it".
3. **Deterministic output only.** Never print or grade: addresses, `typeid(...).name()`, `sizeof` of library types,
   `capacity()`, allocation counts or byte counts (MSVC debug builds allocate container proxies; SSO sizes and
   growth factors differ), whether `std::function` allocates, the contents of a moved-from `std::string`/`vector`
   (valid but unspecified; a moved-from `unique_ptr` is guaranteed null and may be printed), copy/move traces that
   depend on **NRVO** (not guaranteed; only prvalue elision is), the relative order of "construct new element" vs
   "relocate old elements" inside `vector` growth (print counters, not event sequences; use `reserve` to control
   reallocation), `is_lock_free()`, thread ids, timings, interleavings. Floating point: print with
   `std::fixed << std::setprecision(2)` and use values that are exact or far from a rounding edge.
4. **Citations.** Every factual claim carries `[S###]`. S004–S006 (repos) supply vocabulary, structure and
   "before/after" ideas only; they are never the sole source of a tested fact. **No code from S004–S006 is copied
   or closely paraphrased** (S005 has no licence); all examples are original. Where a spec says
   **"S017+ pending"**, write the lesson from the listed sources now and leave an HTML comment
   `<!-- S017+ pending: <what> -->` at the spot; the analyst adds the citation later. A claim with no source
   is written `[unsourced]`, gets no test item, and is listed in `research_requests.md`.
5. **Terminology decisions (conflicts in sources).** "forwarding reference" is the course term; "universal
   reference" (Meyers [S007]) is introduced as a synonym. Exception safety: three guarantees (no-throw, strong,
   basic) per [S015]; "no guarantee" mentioned as the Wikipedia fourth level. Singleton: taught as a pitfall —
   avoid per I.3 [S013]; if needed, a function-local static; the raw-pointer form [S004] is the anti-example.
   Visitor: `variant` + `visit` for a closed set of types, class-based double dispatch for an open hierarchy —
   both legitimate [S005][S006][S011]. CRTP vs deducing `this`: CRTP is the C++20 answer; deducing `this` is a
   preview [S005][S014].
6. **Prior course.** `cpp-for-c-programmers` taught RAII, rule 0/3/5 basics, smart pointers, templates/concepts
   basics, lambdas, `optional`/`variant` basics, thread/mutex/cv/atomic basics. Recap any of it in ≤ 3 sentences
   and link forward; spend the time on depth.
7. **Questions.** IDs: `L##-Q#` (checks), `Q-L##-n` (quizzes), `W1-Qn`, `F-Qn`. ≤ 40 % mcq per file; every lesson
   has ≥ 1 code `exercise` with `language: cpp`, `expected` and `solution` among its checks **and** ≥ 1 in its quiz.
   Distractors come from the misconceptions listed in the sources. Each `### ID` block uses exactly the skill's
   `- key: value` fields; mcq options on one line `A) … B) … C) … D) …`; true-false answers `True`/`False`.
   Difficulty mix per lesson file ≈ 30 % d1 / 50 % d2 / 20 % d3.
8. **Length.** Lessons ≈ 25–30 min reading + checks (L05 ≈ 33). Theory sections ≈ 5 min each, each ending in a
   ▶ Check question that is one of the `## Check questions`. Worked examples ≤ 50 lines each, complete programs.

## Lessons

| Lesson | File | Day | Min | Subtopics | Checks | Quiz Q-L## |
|---|---|---|---|---|---|---|
| L01 | `L01-move-and-forwarding.md` | 1 | 45 | ST01, ST02 | 6 (3+3) | 6 (3+3) |
| L02 | `L02-special-members-exception-safety.md` | 2 | 45 | ST03, ST12 | 6 (3+3) | 6 (3+3) |
| L03 | `L03-variadic-templates-compile-time.md` | 3 | 45 | ST04, ST06 | 6 (3+3) | 6 (3+3) |
| L04 | `L04-concepts-traits-ranges.md` | 4 | 45 | ST05, ST07 | 6 (3+3) | 6 (3+3) |
| L05 | `L05-coroutines-generators.md` | 6 | 45 | ST08 | 4 | 5 |
| L06 | `L06-type-erasure-static-polymorphism.md` | 7 | 45 | ST09, ST10 | 6 (3+3) | 6 (3+3) |
| L07 | `L07-api-design-structural-patterns.md` | 9 | 45 | ST13, ST15 | 6 (3+3) | 6 (3+3) |
| L08 | `L08-creational-behavioural-patterns.md` | 10 | 45 | ST14, ST16 | 7 (3+4) | 6 (3+3) |
| L09 | `L09-idioms-allocators-pmr.md` | 11 | 45 | ST17, ST11 | 6 (3+3) | 6 (3+3) |
| L10 | `L10-threads-locks-condition-variables.md` | 12 | 45 | ST18, ST19, ST20 | 10 (4+3+3) | 8 (2+3+3) |
| L11 | `L11-futures-atomics-thread-pool.md` | 13 | 45 | ST21, ST22, ST23 | 10 (3+4+3) | 8 (3+2+3) |

---

### L01 — Value categories, move semantics and perfect forwarding
- **File:** `plan/lessons/L01-move-and-forwarding.md` · subtopics `[ST01, ST02]` · prerequisites `[]`
- **Sources:** S007 (value categories, move/forward, Meyers), S013 (F.18, F.19), S005 (tracing-type idea only).
- **Key points ST01:** every expression has a type *and* a value category; lvalue / xvalue / prvalue, glvalue and
  rvalue as groupings [S007]. A named rvalue-reference variable is an lvalue → why `std::move` exists [S007].
  `std::move` is an unconditional cast to xvalue; it moves nothing by itself [S007]. Moved-from objects: valid but
  unspecified, only assign or destroy [S007]. `noexcept` moves matter because containers relocate with
  `move_if_noexcept` [S007]. Returning a local by name: no `std::move` (it inhibits elision); returning an
  `X&&` parameter by name needs `std::move` [S007]. F.18: "will-move-from" parameters as `X&&` + `std::move` [S013].
- **Key points ST02:** `T&&` with deduced `T` (function template parameter, `auto&&`) is a forwarding reference;
  `std::vector<T>&&`, `const T&&` and a class template's own `T&&` in a member are not [S007]. Reference collapsing
  (only `&& &&` stays `&&`) [S007]. `std::forward<T>(x)` restores the original category; meaningful only on a
  forwarding reference [S007]. F.19 [S013]. Pitfalls: `std::move` on a forwarding reference steals from callers'
  lvalues; greedy forwarding constructor beats the copy constructor for non-const lvalues [S007].
- **Worked examples (complete programs):**
  1. Overload probe: `void f(int&)`, `void f(const int&)`, `void f(int&&)` each prints its signature; call with a
     variable, a const variable, a literal, `std::move(x)`, `x + 1`, a function returning `int&`, a named `int&&`.
  2. `Tracer` type with counters (copies, moves) and a `noexcept`-toggle via template parameter: `vector<Tracer<true>>`
     vs `vector<Tracer<false>>`, `reserve(1)`, two `push_back`s → print the *counts* of copies/moves (rule 3).
  3. `make_with_log<T>(Args&&... args)` (a `make_unique` look-alike) forwarding to `T`'s constructor; show lvalue →
     copy, rvalue → move, and a `std::unique_ptr<int>` argument that only compiles with forward/move.
  4. Greedy constructor: `struct Person { template<class S> Person(S&& name); Person(const Person&); }` — copying a
     non-const `Person` picks the template; fix with a `requires (!std::is_same_v<std::remove_cvref_t<S>, Person>)`
     constraint (forward link to L04).
- **Misconceptions (distractors):** "`&&` always means rvalue reference"; "`std::move` moves"; "a moved-from
  string is empty"; "`return std::move(local)` is faster"; using `forward` on a non-forwarding parameter.
- **Check ideas:** ST01 mcq "value category of `std::move(v)` / `v` / `v + 1`" (d1); true-false "declaring a
  parameter `Widget&& w` makes `w` an rvalue inside the function" (False, d2); code exercise: given a `Buffer`
  with a copy-only counter, add a `noexcept` move constructor so the program prints `copies=0 moves=1` (d2).
  ST02 short "which of four signatures is a forwarding reference" (accept letter); explain "why does `std::move`
  inside a forwarding wrapper break callers?" (d2); code exercise: fix a wrapper that uses `std::move(arg)` so an
  lvalue argument is copied and an rvalue moved — expected `copy move` (d3).
- **Quiz Q-L01 ideas:** reference collapsing table (short), `return std::move(local)` (explain), predict counts in a
  forwarding chain (code-reading mcq), code exercise: write `call_with_log(f, args...)` forwarding to `f` (d2).

### L02 — Special members at depth and exception safety
- **File:** `plan/lessons/L02-special-members-exception-safety.md` · `[ST03, ST12]` · prerequisites `[L01]`
- **Sources:** S007 (rule of 3/5, move ctor), S013 (C.20, C.21, C.22, C.80, E.2, E.6, E.12, E.19), S015 (guarantees,
  techniques), S006 (Ch. 4 swap/rollback as *idea*; not sole source), S005 (Rule-of-Seven tracing idea only).
- **Key points ST03:** rule of zero (C.20) as default; if you define or delete any copy/move/destructor, define or
  delete all (C.21) [S013]. Declaring a destructor or copy operation suppresses the implicit move operations, so
  `std::move` silently copies [S007]. `=default` to be explicit (C.80), `=delete` to forbid [S013]. Swap: member
  `swap` + non-member friend, call as `using std::swap; swap(a, b);` [S006 idea, S007]. Copy-and-swap assignment
  (unified `operator=(T other)`) and its cost vs separate copy/move assignment.
- **Key points ST12:** no-throw, strong (commit-or-rollback), basic (invariants, no leaks) [S015]. Destructors must
  not throw [S015]. A constructor that throws does not run its own destructor → each member owns its resource
  (two-raw-pointers leak) [S015]. Strong guarantee by "build aside, commit with non-throwing swap/move" [S015].
  `noexcept` on moves and swap; `noexcept` on something that throws calls `std::terminate` [S015][S013 E.12].
  Catch only where you can act (S015); `final_action` (E.19) previewed for L09.
- **Worked examples:**
  1. "Innocent destructor": a class with a `std::vector` member and an added `~Log()` print; `Log b = std::move(a);`
     → output shows `copy` because the implicit move is gone; fix with `=default` on the five or remove the destructor.
  2. `Buffer` owning `std::unique_ptr<int[]>` + size: rule of five with copy-and-swap assignment and `noexcept`
     move/swap; main prints contents after copy, move-assign, self-assign.
  3. Basic vs strong: `Config` holds two `std::vector<Item>`; `Item`'s copy throws on the N-th copy (static counter,
     deterministic). `update_in_place` (basic: state half changed) vs `update_strong` (copy, modify copy, `swap`)
     → after the caught exception print both objects' sizes.
  4. Leaky constructor: two `new`s, the second throws (forced), a static `live` counter shows a leak (`live=1`);
     with `unique_ptr` members `live=0`.
- **Misconceptions:** "rule of five always" (rule of zero first, S013); "release resources in catch blocks";
  "catch(...) everywhere is safe"; "a throwing move is fine because vector will cope" (it falls back to copying).
- **Check ideas:** ST03 mcq "which members does the compiler generate after you declare only a destructor" (d2);
  true-false "a class with only a user-declared copy constructor still gets an implicit move constructor" (False);
  code exercise: complete the rule-of-five `Buffer` (starter has copy only) so main prints the given trace (d2).
  ST12 mcq classify three described functions by guarantee (d1); explain why copy-and-swap gives the strong
  guarantee and what it costs (d2); code exercise: make `Inventory::replace_all` strongly exception safe —
  expected output shows the old state preserved after the failure (d3).
- **Quiz Q-L02 ideas:** `=delete` vs private undeclared (short), ADL swap idiom (mcq), destructor that throws
  (true-false), code exercise: rewrite a two-raw-pointer class to rule of zero so `live=0` prints.

### L03 — Variadic templates, folds, CTAD and compile-time computation
- **File:** `plan/lessons/L03-variadic-templates-compile-time.md` · `[ST04, ST06]` · prerequisites `[L01]`
- **Sources:** S008 (packs, folds, CTAD, constexpr/consteval/constinit, if constexpr), S013 (T.* rules where
  relevant), S005 (compile-time examples idea). **S017+ pending** (tutorial sources for D04/D06: richer fold and
  compile-time examples).
- **Key points ST04:** template and function parameter packs, `sizeof...`, pack expansion `pattern...` in argument
  lists, initialisers, base lists, lambda captures [S008]. Folds (C++17): unary/binary, left/right; empty pack only
  with `&&` (true), `||` (false), `,` (void()) [S008]. Binary fold with an init value for `+` on possibly empty packs.
  CTAD: implicit guides from constructors, the copy-deduction candidate, user deduction guides, C++20 aggregate
  CTAD [S008]. Pitfalls: `std::vector v{1, 2}` (2 elements) vs `std::vector v(1, 2)` (one 2)… and `std::vector v2{v1}`
  copies (copy-deduction candidate) [S008].
- **Key points ST06:** `constexpr` function may run at compile or run time — compile time is guaranteed only in a
  constant-evaluated context [S008]. `consteval` = immediate function, every call constant [S008]. `constinit`
  guarantees static initialisation, not constness [S008]. `if constexpr`: discarded branch not instantiated **in a
  template**; outside templates both branches are still checked [S008]. C++20 widens constexpr (transient
  allocation, virtual calls, try blocks) — mention only; examples use `std::array` [S008]. `static_assert` as a
  compile-time unit test.
- **Worked examples:**
  1. `print_all(args...)` with a comma fold and separators; `sum(args...)` as `(0 + ... + args)`; `all_positive`
     with `&&` on an empty pack → `true`.
  2. Pack expansion in a function call: `apply_to_each(f, args...)` and `count_matching<T>(args...)` using
     `(std::is_same_v<T, Args> + ...)`.
  3. CTAD: `template<class T> struct Named { std::string name; T value; };` (aggregate CTAD) and a class
     `Box(const char*)` with a deduction guide to `Box<std::string>`; `std::vector` brace vs paren pitfall printing sizes.
  4. `consteval` table: `std::array<int, 10>` of squares/factorials built by a consteval function, checked with
     `static_assert`, then indexed at run time; a `constexpr` function used both in `static_assert` and with a
     run-time argument.
  5. `describe(const T&)` with `if constexpr` on `std::is_integral_v`, `std::is_floating_point_v`, string-like →
     different text per type.
- **Misconceptions:** "constexpr means compile time"; "`if constexpr` skips checking outside templates"; empty
  `+` fold compiles; "CTAD picks `vector<vector<int>>` for `vector v2{v1}`".
- **Check ideas:** ST04 predict output of a left vs right fold with `-` (`(... - args)` vs `(args - ...)` on 10,3,2)
  (d2); true-false "a unary fold over `+` accepts an empty pack" (False, d1); code exercise: write
  `max_of(first, rest...)` with a fold (expected given) (d2). ST06 mcq "which call fails to compile" with a
  `consteval` function and a run-time argument (d2); short: keyword that guarantees constant initialisation
  without constness (`constinit`) (d1); code exercise: write a `consteval` function computing the n-th Fibonacci
  number, use it in `static_assert` and print a compile-time table (d2).
- **Quiz Q-L03 ideas:** `sizeof...` (short), deduction guide (exercise: make `Box b{"hi"}` deduce `Box<std::string>`,
  output `std::string` via `if constexpr` + `is_same_v`, d3), CTAD mcq, `if constexpr` explain.

### L04 — From SFINAE to concepts; type traits; ranges and views
- **File:** `plan/lessons/L04-concepts-traits-ranges.md` · `[ST05, ST07]` · prerequisites `[L03]`
- **Sources:** S008 (SFINAE, constraints, traits), S013 (T.10, T.20, T.41, T.48), S006 (Ch. 7 SFINAE as legacy
  context only), S009 (ranges, views, MSVC page), S010 (generator ↔ ranges bridge, mention only).
  **S017+ pending** (ranges tutorial: pipeline pitfalls, view lifetime, const-iteration).
- **Key points ST05:** substitution failure in the immediate context removes a candidate silently; errors outside it
  are hard errors [S008]. `enable_if` and its redeclaration pitfall (two overloads differing only in a default
  template argument) [S008]. Concepts: `concept`, requires-clause, requires-expression (simple, type, compound
  `{ e } -> std::convertible_to<T>`), subsumption picks the more constrained overload [S008]. T.10 constrain every
  template argument; T.20 concepts need semantics; T.48 `enable_if` only as fallback [S013]. Traits: queries
  (`is_same_v`, `is_integral_v`, `is_constructible_v`), transformations (`remove_cvref_t`, `decay_t`,
  `conditional_t`), `_v`/`_t` helpers [S008].
- **Key points ST07:** ranges algorithms take whole ranges and projections [S009]. A view is cheap to copy, does
  not own, evaluates lazily on iteration [S009]. Pipelines `|` with `views::iota`, `filter`, `transform`, `take`,
  `drop`, `reverse`, `keys/values` [S009]. Laziness: traversing twice re-runs the lambdas; `filter` caches
  `begin()`, so a filter view is generally not const-iterable [S009]. Dangling: algorithms on a temporary return
  `std::ranges::dangling` [S009]. Materialising in C++20: loop or iterator-pair constructor via `views::common`;
  `std::ranges::to` is C++23 preview [S009]. Do not modify the underlying container while a view exists [S009].
- **Worked examples:**
  1. `twice(x)` for arithmetic types three ways: `enable_if` overload, requires-clause, `if constexpr` — same output.
  2. `concept HasArea = requires(const T& s) { { s.area() } -> std::convertible_to<double>; };` and
     `total_area(shapes...)`; a type without `area()` → show the (fragment) error message shape.
  3. Subsumption: `void f(std::integral auto)` vs `void f(std::signed_integral auto)` → call with `-1`, `1u`.
  4. Pipeline: squares of the multiples of 3 in `views::iota(1, 30)`, `take(4)` → `9 36 81 144`.
  5. Projection: `std::ranges::sort(people, {}, &Person::age)`; `std::ranges::max(people, {}, &Person::name)`.
  6. Laziness probe: a `transform` lambda increments a counter; iterate the view twice → `calls=2n` (transform
     only, no filter, so the count is fixed).
  7. Dangling: `auto it = std::ranges::find(make_vec(), 3);` as a commented fragment explaining the
     `dangling` type; correct version with a named vector.
- **Misconceptions:** "a view is a container"; "views are always free"; "concepts check semantics"; "SFINAE
  catches any error in the body"; "you can iterate a `const` filter view".
- **Check ideas:** ST05 mcq "which failure is SFINAE-friendly (immediate context)" (d3); true-false "if two
  constrained overloads both match, the more constrained one wins" (True, d1); code exercise: write concept
  `Printable` (`os << t` valid) and a constrained `print_all` — expected output given (d2). ST07 predict pipeline
  output (`iota | filter | transform | take`) (d1); explain why `find` on a temporary vector returns `dangling` (d2);
  code exercise: sort a vector of `Employee` by salary with a projection and print the top 3 names via
  `views::take` (d2).
- **Quiz Q-L04 ideas:** `remove_cvref_t<const int&>` (short), convert an `enable_if` pair to concepts (exercise),
  laziness count (mcq), view lifetime (true-false).

### L05 — Coroutines: the machinery and a hand-written generator
- **File:** `plan/lessons/L05-coroutines-generators.md` · `[ST08]` · prerequisites `[L01, L04]`
- **Sources:** S010 (cppreference coroutines + Baker promise type), S013 (CP.52 no locks across suspension; CP
  rule on reference parameters only if present in S013 summary — otherwise S010 lifetime hazards).
  **S017+ pending** (tutorial-level generator for MSVC `/std:c++20`, compiler notes).
- **Key points:** a function is a coroutine if its body uses `co_await`, `co_yield` or `co_return`; restrictions
  (no `return`, not `constexpr`, not `main`, constructor or destructor) [S010]. Three parts: coroutine frame (heap,
  allocation may be elided), promise object, `std::coroutine_handle` (non-owning) [S010]. Promise interface:
  `get_return_object`, `initial_suspend`, `final_suspend` (must be `noexcept`), `return_void`/`return_value`,
  `unhandled_exception`, `yield_value` [S010]. Awaiters: `await_ready`, `await_suspend`, `await_resume`;
  `suspend_always`/`suspend_never` [S010]. Generator: promise stores the current value; wrapper is move-only and
  destroys the handle exactly once; `final_suspend` returns `suspend_always` so the wrapper can see `done()` [S010].
  Lifetime hazards: by-value parameters are copied into the frame, reference parameters and captures may dangle;
  resuming a finished coroutine is UB [S010]. Coroutines are not threads; no locks held across suspension
  [S010][S013 CP.52]. `std::generator` (C++23) only as preview text.
- **Worked examples:**
  1. Minimal `Generator<int>` (≈ 45 lines: promise, handle, iterator with `std::default_sentinel_t`, move-only)
     and `counter(1, 5)` used in a range-for → `1 2 3 4 5`.
  2. Infinite `fibonacci()` + `break` after 10 values.
  3. Trace promise: each hook prints (`get_return_object`, `initial_suspend`, `resume`, `yield 1`, …,
     `final_suspend`, `destroy`) — single-threaded, so the order is deterministic. Toggle lazy vs eager start.
  4. Dangling parameter: `Generator<char> chars(const std::string& s)` called with a temporary — shown as a
     fragment with explanation; fixed version takes `std::string` by value (runnable).
  5. Preview: same counter with `std::generator<int>` as a `text` block marked C++23.
- **Misconceptions:** "`co_await` starts a thread"; "the generator object can be copied"; "`final_suspend` can be
  `suspend_never` in a generator" (frame destroyed before the caller checks `done()`); "the frame keeps referenced
  arguments alive".
- **Check ideas (4):** mcq "what makes `f` a coroutine" (d1); true-false "`co_await` always suspends" (False —
  `await_ready`) (d2); code exercise: starter contains the full `Generator<T>`; write `range(a, b, step)` and print
  `0 3 6 9` (d2); explain why the generator's copy constructor is deleted (d2).
- **Quiz Q-L05 ideas (5):** order of the trace (code-reading mcq, d2), `initial_suspend` lazy vs eager (short),
  dangling reference (explain, d3), code exercise: `squares(n)` generator with the given template, print the first
  6 (d2), CP.52 (true-false).

### L06 — Type erasure and static polymorphism
- **File:** `plan/lessons/L06-type-erasure-static-polymorphism.md` · `[ST09, ST10]` · prerequisites `[L02, L03]`
- **Sources:** S011 (function, any, variant, visit, comparison), S005 (type-erasure triad, compare-the-variants
  idea), S006 (Ch. 6/8 as idea), S014 (CRTP), S003 (why pools need move-only task wrappers — forward link).
- **Key points ST09:** `std::function<R(Args...)>`: copyable, may allocate (SBO allowed, not guaranteed), empty call
  throws `bad_function_call` [S011]. `std::any`: any copy-constructible type, `any_cast` needs the exact type,
  throws `bad_any_cast` or returns null for the pointer form [S011]. Hand-written erasure: private `Concept`
  interface + `Model<T>` template + value-semantic wrapper (clone for copy) [S005][S011]. Comparison: virtual = open
  types / closed operations; `variant` = closed types / open operations; erasure = open types with a chosen
  interface [S011]. `std::function` cannot hold a move-only callable (C++23 `move_only_function` preview)
  [S011][S003].
- **Key points ST10:** CRTP: `Base<Derived>` calls `static_cast<Derived&>(*this).impl()`; static dispatch, mixins
  (instance counter, operators from `<`) [S014]. Pitfall: wrong derived argument — guard with a private
  constructor + `friend Derived` [S014]. `std::variant`: closed tagged union, `holds_alternative`, `get_if`,
  `valueless_by_exception` [S011]. `std::visit` with the `overloaded` helper or a generic lambda + `if constexpr`;
  all alternatives must be handled, same return type [S011]. Deducing `this` as a C++23 preview [S005].
- **Worked examples:**
  1. `std::vector<std::function<int(int)>>` holding a lambda, a free function, a functor and a capturing lambda;
     calling an empty function → catch `bad_function_call`.
  2. `std::any` box: store `int`, `std::string`; `any_cast<double>` on an int → caught `bad_any_cast`.
  3. Hand-written `AnyPrintable` (original example): three unrelated types with `print(std::ostream&)` stored by value
     in one vector; copies are deep.
  4. CRTP `Counted<T>` mixin reporting live counts for two classes; `Comparable<T>` deriving `==`, `!=`, `>` from `<`.
  5. Shapes as `std::variant<Circle, Rect, Triangle>` with an `overloaded` visitor computing area and a second
     visitor for names; areas printed with fixed precision 2; then a two-variant visit (collision table).
- **Misconceptions:** "`std::function` is free"; "`any` is a typed design"; "visit can skip an alternative";
  "CRTP gives runtime polymorphism"; "variant can be recursive without indirection".
- **Check ideas:** ST09 mcq open/closed set classification (d1); true-false "`std::function` never allocates" (False,
  d1); code exercise: write a type-erased `Callback` list that accepts a functor and a lambda and prints results (d3).
  ST10 short "what does CRTP stand for / which cast does the base use" (d1); code exercise: add a `Square`
  alternative and its visitor branch so the program prints the given total area (d2); explain CRTP vs virtual
  trade-offs (d2).
- **Quiz Q-L06 ideas:** `any_cast` exact type (mcq), `valueless_by_exception` (short), code exercise: `Comparable<T>`
  mixin (expected given), explain closed vs open polymorphism for a plugin system.

### L07 — API design and structural patterns
- **File:** `plan/lessons/L07-api-design-structural-patterns.md` · `[ST13, ST15]` · prerequisites `[L02, L06]`
- **Sources:** S013 (I.1, I.2, I.3, I.4, I.11, I.25, R.1, R.3, R.20, R.30, R.37, E.2, E.12), S014 (pimpl, GotW #100),
  S015 (error contracts, noexcept), S005 (errors-as-values, variants per pattern), S004 (GoF intents; old-style
  anti-examples), S006 (Ch. 17 decorator/adapter as idea). RR-002 open (ABI stability, strong types).
- **Key points ST13:** ownership in signatures: raw pointer/reference = non-owning (R.3, I.11), `unique_ptr` by
  value = sink, `shared_ptr` only for shared lifetime, smart-pointer parameters only to express lifetime (R.30,
  R.37) [S013]. Strongly typed interfaces (I.4): wrapper types (`Meters`, `Seconds`) with explicit constructors
  stop argument swaps [S013]. Error contracts: throw when a function cannot do its job (E.2), `noexcept` where it
  cannot fail (E.12) [S013][S015]; errors-as-values via `std::variant<T, Error>` in C++20 (`std::expected` preview)
  [S005]. Pimpl: hides private members, cuts rebuilds and header includes; `unique_ptr<Impl>` needs the destructor
  and moves defined where `Impl` is complete [S014]. ABI stability as a benefit is `[unsourced]` until RR-002.
- **Key points ST15:** Adapter (convert an interface — e.g. C-style callback API to a C++ interface; object adapter
  preferred to class adapter), Decorator (same interface, adds behaviour, stackable), Bridge (abstraction and
  implementation vary independently; pimpl is its degenerate form), Proxy (same interface, controls access: lazy,
  remote, protection) [S004][S014][S006]. Modern form: `unique_ptr` composition, lambdas as adapters [S005].
- **Worked examples:**
  1. Strong types: `struct Meters { explicit Meters(double); double value; };` etc.; `speed(Meters, Seconds)`;
     the swapped call shown as a non-compiling fragment.
  2. Pimpl `Widget` in one file: class with `struct Impl; std::unique_ptr<Impl> p;` and out-of-line `~Widget()`
     defined after `Impl`; explain what fails when `~Widget() = default;` sits in the header.
  3. Parse function with error contract: `std::variant<int, ParseError>` + `std::visit`; compare to a throwing version.
  4. Adapter: legacy `void legacy_write(const char* tag, int level, const char* msg)` behind a `Logger` interface.
  5. Decorator stack: `TextSource` interface, `UpperCase`, `Trim`, `Prefix` decorators composed in different orders
     → different outputs.
  6. Proxy: `LazyImage` loads on first `draw()` (prints `loading` once).
- **Misconceptions:** "pass `shared_ptr` by value everywhere to be safe"; "raw pointer parameter means
  ownership"; "decorator = inheritance of the concrete class"; "pimpl is free" (extra allocation and indirection).
- **Check ideas:** ST13 mcq "which signature says the function takes ownership" (d1); true-false "with
  `std::unique_ptr<Impl>`, a destructor defaulted in the header (where `Impl` is incomplete) compiles" (False, d2);
  code exercise: introduce strong types so the given program prints the computed speed and the swapped call
  becomes impossible (d2). ST15 mcq adapter vs decorator vs proxy from a scenario (d2); code exercise: write a
  `Censor` decorator so the stack prints the expected line (d2); explain bridge vs pimpl (d3).
- **Quiz Q-L07 ideas:** R.37 (short), errors-as-values with variant (exercise), proxy kinds (mcq), pimpl costs (explain).

### L08 — Creational and behavioural patterns in modern C++
- **File:** `plan/lessons/L08-creational-behavioural-patterns.md` · `[ST14, ST16]` · prerequisites `[L06, L07]`
- **Sources:** S004 (GoF catalogue, singleton/strategy anti-examples), S005 (modern variants per pattern,
  variant FSM), S006 (Ch. 9 builder/chaining, Ch. 13 virtual construction, Ch. 15 singleton, Ch. 18 visitor — ideas),
  S013 (I.3, R.20, R.3), S011 (function/variant/visit). RR-001 (thread-safe local static), RR-003 (observer lifetime).
- **Key points ST14:** factory function returning `std::unique_ptr<Base>` (R.20) and a registry
  `std::map<std::string, std::function<std::unique_ptr<Shape>()>>` [S013][S011][S005]. Builder: fluent chaining
  returning `*this`; C++20 designated initializers as the lightweight alternative for aggregates [S006][S005].
  Singleton: hidden global state, order-of-initialisation and testing problems; avoid (I.3) — prefer passing the
  dependency [S013]; S004's raw singleton with `restart()` leaves a dangling pointer [S004]; function-local static
  form [S005][S006] — its thread-safe initialisation since C++11 is `[unsourced]` until RR-001, not tested.
- **Key points ST16:** Strategy as `std::function` member or template parameter instead of a raw `Strategy*`
  [S004][S005]; Command as a queue of callables with paired undo [S005]; Observer: subscription must not outlive
  the subject/observer — RAII subscription token that unsubscribes in its destructor (weak_ptr variant mentioned)
  [S005][S004]; State as `std::variant` of state structs + `std::visit` transitions vs classic GoF classes [S005];
  Visitor: variant + visit (closed types) vs double dispatch (open hierarchy) [S005][S006][S011].
- **Worked examples:**
  1. Shape factory registry: register three creators, create by name, unknown name → `nullptr` handled.
  2. `ReportBuilder` with chaining, and the same configuration as a designated-initializer aggregate.
  3. "What is wrong with this singleton" — an original raw-pointer singleton with `reset()` that deletes without
     nulling; shown as a fragment + explanation (no UB executed); then the dependency-injected version.
  4. `Checkout` with a pricing strategy `std::function<int(int)>` swapped at run time (integer cents).
  5. Text editor commands: `struct Command { std::function<void()> run, undo; };` with an undo stack.
  6. `Subject` with `Subscription` RAII tokens; an observer leaving scope stops receiving events.
  7. Traffic light: `std::variant<Red, Green, Yellow>` with `visit`-based `next()` and printing.
- **Misconceptions:** "singletons are fine because they are thread-safe"; "strategy needs an interface
  hierarchy"; "observer can store raw pointers safely"; "variant visitor replaces every visitor".
- **Check ideas (7):** ST14 mcq "which problem does I.3 cite for singletons" (d1); explain factory returning
  `unique_ptr` vs raw pointer (d2); code exercise: add a `"hexagon"` creator to the registry so the program prints the
  expected list (d2). ST16 true-false "a strategy stored as `std::function` can be a capturing lambda" (True, d1);
  code exercise: implement `undo()` for an `Append` command (d2); code exercise: add a `Paused` state to the
  variant machine (d3); mcq observer lifetime bug in a given snippet (d2).
- **Quiz Q-L08 ideas:** builder vs designated initializers (short), strategy as template parameter vs
  `std::function` (explain), code exercise: RAII subscription token, open/closed visitor choice (mcq).

### L09 — Idioms (ScopeGuard, NVI, policies) and PMR allocators
- **File:** `plan/lessons/L09-idioms-allocators-pmr.md` · `[ST17, ST11]` · prerequisites `[L02, L06]`
- **Sources:** S014 (NVI, policy-based design, CRTP recap), S013 (E.19 final_action, C.35, R.1), S006 (Ch. 11
  ScopeGuard, Ch. 16 policies — ideas), S005 (Rule-of-Seven / idiom variants), S012 (pmr). **S017+ pending** (PMR
  tutorial). RR-004 open (ScopeGuard second source).
- **Key points ST17:** RAII generalised: a ScopeGuard runs a lambda at scope exit; `dismiss()` for commit paths;
  `final_action` in the Guidelines (E.19) [S013][S006]. NVI: public non-virtual function wraps private virtual hooks,
  adding pre/post-conditions or logging; base destructor public virtual or protected non-virtual (C.35)
  [S014][S013]. Policy-based design: host template with orthogonal policy parameters (checking, logging), a
  compile-time Strategy; allocators are the standard example; constrain policies with concepts; pitfall: policy
  explosion [S014].
- **Key points ST11:** allocator in the container type makes `vector<int, A>` and `vector<int, B>` unrelated types
  [S012]. `std::pmr::polymorphic_allocator` holds a `memory_resource*` → one type `std::pmr::vector<int>` [S012].
  Resources: `new_delete_resource`, `null_memory_resource`, `monotonic_buffer_resource` (bump, frees at the end),
  `unsynchronized_/synchronized_pool_resource`; default resource [S012]. Scoped propagation into nested pmr
  containers [S012]. Lifetime: resource outlives containers; copying a pmr container without a resource falls back
  to the default; monotonic grows in long loops; unsynchronized resources are not thread-safe [S012].
- **Worked examples:**
  1. `ScopeGuard` (≈ 20 lines, original) used in a two-step "transaction": on failure the guard rolls back, on
     success `dismiss()`; output shows both paths.
  2. NVI `Document::save()` validating and logging around private `do_save()`; two derived classes.
  3. Policy host `CheckedArray<T, N, CheckPolicy>` with `ThrowOnError` and `ClampIndex` policies; a concept
     `IndexPolicy` constrains the parameter.
  4. PMR: `std::array<std::byte, 4096>` buffer + `monotonic_buffer_resource` with `null_memory_resource()` upstream;
     a `pmr::vector<pmr::string>` of 5 short words fills it → prints the words and `heap: not used` (the null upstream
     would have thrown). Then a too-small buffer → catch `std::bad_alloc` → prints `out of arena`. (Use generous
     and clearly-too-small sizes; never print byte counts.)
  5. Counting resource subclass (`do_allocate/do_deallocate/do_is_equal`) forwarding upstream; print only
     `balanced: yes` (allocations == deallocations at the end), never the counts.
- **Misconceptions:** "a guard needs a class per resource"; "public virtual functions are more flexible";
  "pmr::string and std::string are the same type"; "monotonic resources reuse freed memory"; "the allocator owns
  the resource".
- **Check ideas:** ST17 code exercise: complete a `ScopeGuard` with `dismiss()` so the program prints the expected
  commit/rollback lines (d2); mcq what NVI lets the base class enforce (d1); explain policy-based design vs
  runtime strategy (d2). ST11 mcq "why `std::pmr::vector<int>` is one type for every resource" (d1); true-false
  "a monotonic_buffer_resource reuses memory released by deallocate" (False, d2); code exercise: build a
  `pmr::vector<int>` on a stack buffer with a null upstream and print the sum (d2).
- **Quiz Q-L09 ideas:** C.35 (short), policy concept (exercise), resource lifetime bug (spot-the-bug mcq),
  `set_default_resource` (true-false).

### L10 — Threads, locks and condition variables (condensed)
- **File:** `plan/lessons/L10-threads-locks-condition-variables.md` · `[ST18, ST19, ST20]` · prerequisites `[L01, L06]`
- **Sources:** S016 (jthread, stop_token, scoped_lock, condition_variable), S001 (deadlock guidelines, swap example,
  unique_lock, interface races, cv queue), S003 (interruption ideas), S013 (CP.8, CP.20–CP.26, CP.42, CP.44, CP.50).
- **Key points ST18:** destroying a joinable `std::thread` calls `terminate`; `jthread` joins in its destructor and
  owns a `stop_source`; callable may take `std::stop_token` first [S016]. Cooperative cancellation:
  `request_stop`, `stop_requested`, `stop_callback`; `condition_variable_any::wait` with a stop token [S016].
  CP.26 don't detach; CP.24-26 lifetime of shared data [S013].
- **Key points ST19:** data race = UB (recap) [S013]; `lock_guard`, `unique_lock`, `scoped_lock` (C++17, many mutexes,
  deadlock-avoiding) [S016][S001]. Deadlock as a wait cycle; argument-dependent lock order (swap(a,b) vs swap(b,a))
  defeats a "fixed order" [S001]. Guidelines: no second lock while holding one, no user code under a lock (CP.22),
  same global order, lock hierarchy [S001][S013]. Never bare `lock()/unlock()` (CP.20), name guards (CP.44), mutex
  next to its data (CP.50) [S013].
- **Key points ST20:** `wait(lock, pred)` loops for spurious wake-ups; never wait without a condition (CP.42); change
  the shared state under the mutex, then notify; `notify_one` vs `notify_all` [S016][S001][S013]. Interface races:
  `empty()` + `front()` + `pop()` → combined `try_pop` / `wait_and_pop` [S001].
- **Worked examples (output never depends on scheduling):**
  1. `jthread` worker looping on `stop_requested()`; main requests stop; prints `worker stopped` (not iteration counts);
     plus a `stop_callback` that prints once.
  2. Bank: two accounts, two threads doing 1000 opposite transfers with `std::scoped_lock`; prints `total=2000` and
     `no deadlock`. The deadlocking version shown as a fragment.
  3. `BlockingQueue<int>` (mutex + cv, `push`, `wait_and_pop`, `close`); producer pushes 1..100, consumer sums → `5050`.
  4. `condition_variable_any` wait with a stop token: main calls `request_stop()`; worker prints `woken by stop`.
- **Misconceptions:** "jthread stops threads forcibly"; "a fixed lock order in code is always a global order";
  "`if (!q.empty()) q.pop()` is safe with a locked `empty`"; "notify without holding/changing state under the mutex
  is fine"; "`wait` without predicate is OK if you notify".
- **Check ideas (10):** ST18 true-false "destroying a joinable `std::thread` joins it" (False, d1); mcq what
  `request_stop` does (d1); short "type of the first parameter a jthread callable may take" (accept
  `std::stop_token` | `stop_token`) (d1); code exercise: convert a `std::thread` + manual flag program to `jthread` +
  `stop_token`, expected `stopped` (d2). ST19 spot-the-deadlock mcq (d2); code exercise: fix a two-mutex transfer with
  `std::scoped_lock`, expected `total=…` (d2); explain why calling a callback under a lock is risky (d3). ST20 mcq
  why the predicate overload exists (d1); code exercise: complete `wait_and_pop` so the sum prints (d2); explain
  the interface race in `empty()`/`pop()` (d3).
- **Quiz Q-L10 ideas (8):** stop_callback (short), jthread destructor order (mcq), lock hierarchy (explain), CP.44
  unnamed guard bug (true-false), code exercise: counter with `scoped_lock` from 4 threads → fixed total,
  `notify_all` vs `notify_one` (mcq), spurious wake-up (true-false), code exercise: bounded `try_pop` returning
  `std::optional<int>`.
- **End pointer:** `cpp-concurrency` L02–L05 for depth.

### L11 — Futures, atomics and a small thread pool (condensed)
- **File:** `plan/lessons/L11-futures-atomics-thread-pool.md` · `[ST21, ST22, ST23]` · prerequisites `[L10]`
- **Sources:** S001 (futures, async policies, packaged_task, cv queue), S016 (future family, atomic, memory_order),
  S002 (memory location, data race, synchronizes-with, flag pattern), S003 (pool, packaged_task wrapper,
  granularity, tasks waiting on tasks), S013 (CP.8, CP.100–CP.111), S005 (bounded queue/backpressure idea).
- **Key points ST21:** `std::async` default policy may defer (possibly never run on another thread); `launch::async`
  forces a thread [S001]. `future` move-only, `get()` once and rethrows stored exceptions; `shared_future` copyable
  [S016][S001]. A future from `std::async` blocks in its destructor [S016]. `promise` (`set_value`, `set_exception`),
  `packaged_task` = callable + future, the pool building block [S001][S016].
- **Key points ST22:** memory location; data race = two accesses, one a write, one non-atomic, no ordering → UB
  [S002]. `std::atomic<T>` for trivially copyable `T`; `load/store/exchange/compare_exchange/fetch_add`; default
  `seq_cst` [S016][S002]. Acquire/release flag pattern: release-store after writing data, acquire-load in a loop
  before reading [S002]. Relaxed = atomicity only, fine for counters, wrong for flags [S002]. `volatile` is not
  synchronisation (CP.8); don't write lock-free code unless you must (CP.100); no hand-written DCLP (CP.111) [S013].
  Lock-freedom is a platform property — never printed.
- **Key points ST23:** pool = fixed workers pulling from a thread-safe queue [S003]. Simplest: `std::function<void()>`
  tasks [S003]. Returning values: wrap a `packaged_task` in a `shared_ptr` because `std::function` needs copyable
  callables (C++23 `move_only_function` preview) [S003][S011]. Destructor signals done and joins (`jthread` makes it
  automatic) [S003][S016]. Granularity; tasks that block on sub-task futures can starve the pool [S003].
- **Worked examples:**
  1. `std::async(std::launch::async, …)` summing two halves of a vector → `sum=…`; deferred policy shown running
     on `get()` (print from the task, deterministic because `get()` waits).
  2. `promise<int>` with `set_exception`; consumer prints `caught: bad input`.
  3. `std::atomic<int>` counter, 4 `jthread`s × 10000 increments → `40000`; the non-atomic version as a fragment.
  4. Release/acquire publication: writer fills a struct, release-stores `ready`; reader spins with acquire-load and
     prints the payload `42` (the only possible output).
  5. `ThreadPool` (≈ 45 lines): `std::vector<std::jthread>`, mutex + `condition_variable_any` with stop token,
     `submit()` returning `std::future<R>`; submit squares of 1..10 and print results in submission order → fixed list.
- **Misconceptions:** "`std::async` always creates a thread"; "a future's destructor never blocks"; "atomic means
  ordered"; "relaxed is fine for a ready flag"; "`std::function` can hold a `packaged_task`"; "one thread per task".
- **Check ideas (10):** ST21 mcq default launch policy (d1); true-false "`future::get` can be called twice" (False, d1);
  code exercise: compute two results with `async` and print their sum (d2). ST22 mcq "which pair establishes
  synchronizes-with" (d2); true-false "`volatile int` is enough for a ready flag" (False, d1); explain why a relaxed
  flag can let the reader see stale data (d3); code exercise: make a racy counter correct with `std::atomic` →
  `20000` (d1). ST23 explain why the pool wraps `packaged_task` in `shared_ptr` (d2); mcq tasks-waiting-on-tasks
  starvation (d3); code exercise: complete `submit()` in a given pool so the futures print `1 4 9 16` (d3).
- **Quiz Q-L11 ideas (8):** shared_future (short), async destructor (mcq), promise exception (exercise), seq_cst
  default (true-false), memory location / bit-field (mcq), pool shutdown order (explain), granularity (short),
  code exercise: pool-based parallel sum with futures.
- **End pointer:** `cpp-concurrency` L08–L12.

## Exams

| File | Day | Questions | Coverage | Code items | Notes |
|---|---|---|---|---|---|
| `Q-L01` … `Q-L09` | per lesson | 6 each (L05: 5) | the lesson's subtopics, split as in the lesson table | ≥ 1 each | no output hints before submission |
| `Q-L10`, `Q-L11` | 12, 13 | 8 each | ST18 2 / ST19 3 / ST20 3; ST21 3 / ST22 2 / ST23 3 | 2 each | concurrency outputs: totals/invariants only |
| `W1-review` | 8 | 18 | ST01 2, ST02 2, ST03 2, ST05 2, ST09 2, ST10 2, ST12 2, ST04 1, ST06 1, ST07 1, ST08 1 | 3 (ST03 rule-of-five fix, ST05 concept, ST07 pipeline) | ≤ 7 mcq; difficulty ≈ 5 d1 / 9 d2 / 4 d3 |
| `final` | 14 | 46 | every ST × 2, F-Q1…F-Q46 in ST order (F-Q1–2 = ST01 …) | 4 (ST02 forwarding fix, ST10 visitor, ST12 strong guarantee, ST19 `scoped_lock` fix) — short edits | ≤ 18 mcq; ≈ 14 d1 / 23 d2 / 9 d3; ≥ 70 % quick items |

Exam items are new (never copies of check/quiz items, not even with renamed variables). Each file: `## Questions`
(no `answer`/`grading`) then `## Answer Key` with answer + grading notes per ID; code items keep `solution` in the
key section per the importer's format.

## Question totals (budget; writers must hit these numbers)

| Subtopic | W | Checks | Quiz | W1 | Final | Total |
|---|---|---|---|---|---|---|
| ST01 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST02 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST03 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST04 | 2 | 3 | 3 | 1 | 2 | 9 |
| ST05 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST06 | 2 | 3 | 3 | 1 | 2 | 9 |
| ST07 | 2 | 3 | 3 | 1 | 2 | 9 |
| ST08 | 2 | 4 | 5 | 1 | 2 | 12 |
| ST09 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST10 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST11 | 1 | 3 | 3 | 0 | 2 | 8 |
| ST12 | 3 | 3 | 3 | 2 | 2 | 10 |
| ST13 | 2 | 3 | 3 | 0 | 2 | 8 |
| ST14 | 2 | 3 | 3 | 0 | 2 | 8 |
| ST15 | 2 | 3 | 3 | 0 | 2 | 8 |
| ST16 | 3 | 4 | 3 | 0 | 2 | 9 |
| ST17 | 2 | 3 | 3 | 0 | 2 | 8 |
| ST18 | 2 | 4 | 2 | 0 | 2 | 8 |
| ST19 | 3 | 3 | 3 | 0 | 2 | 8 |
| ST20 | 2 | 3 | 3 | 0 | 2 | 8 |
| ST21 | 2 | 3 | 3 | 0 | 2 | 8 |
| ST22 | 2 | 4 | 2 | 0 | 2 | 8 |
| ST23 | 2 | 3 | 3 | 0 | 2 | 8 |
| **Total** | | **73** | **69** | **18** | **46** | **206** |

Subtopics at exactly 8 (ST11, ST13–ST15, ST17–ST23) have no slack: a writer who drops an item must replace it.
Remedial `R-ST##` files (≥ 6 items each) are added later only for subtopics that end up `struggling`/`developing`.
