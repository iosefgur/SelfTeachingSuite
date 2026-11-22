# C++ for C programmers — 21-day plan (experienced C programmer, 45 min/day)

Audience: developers fluent in C (pointers, manual memory, the preprocessor, build tools)
who are advanced beginners in C++. Programming basics are skipped; every lesson contrasts
the C idiom with the modern C++17/20 idiom (C++23 noted where relevant, e.g. `std::expected`).

## Learning goals
By day 21 the student can:
1. Explain why C++ is not a superset of C and port C code that breaks or silently changes meaning (ST01).
2. Replace C habits (macros, `NULL`, plain enums, unchecked narrowing, index loops) with `constexpr`, `nullptr`, `enum class`, `{}`-init, `auto` and range-for (ST02).
3. Use references and `const` to express non-null, non-owning, read-only access (ST03), and use overloading, default arguments and namespaces instead of prefix-naming (ST04).
4. Design classes whose constructors/destructors own resources (RAII), and choose the rule of zero/three/five correctly, including move semantics (ST05, ST06).
5. Manage dynamic memory without `malloc`/`free` or naked `new`/`delete`: `unique_ptr` by default, `shared_ptr`/`weak_ptr` only for shared ownership (ST07).
6. Use `std::string`, `std::string_view`, standard containers, `std::span`, algorithms and lambdas instead of `char*`, raw arrays, `qsort` and function pointers, while respecting view/iterator lifetimes (ST08–ST10).
7. Write type-safe generic code with templates and concepts instead of macros and `void*` (ST11).
8. Build runtime polymorphism with virtual functions, explain it in terms of a C function-pointer table, and avoid slicing, missing virtual destructors and silent override mismatches (ST12).
9. Choose an error-handling strategy (exceptions vs error codes vs `optional`/`variant`/`expected`) and justify it (ST13).
10. Replace C casts with named casts and recognise UB that C programmers carry over (type punning, strict aliasing, lifetime, dangling views), and detect it with warnings and sanitizers (ST14, ST15).
11. Organise headers and translation units correctly (ODR, `inline`, templates in headers, modules) and mix C and C++ through `extern "C"` (ST16).
12. Translate pthreads code to `std::thread`/`jthread`, `std::mutex` with RAII locks, `condition_variable` and `std::atomic` (ST17).

## Schedule
14 new-material days (67 %), 3 review-exam days, 3 buffer days, final on day 21.
Each day reserves ~20 % (≈ 9 min) for repetitions chosen by the teacher from `progress.py due`.
On new-material days the per-lesson quiz `Q-L##` is taken at the end of the session.

| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02 | Q-L01 |
| 2 | new | L02 | ST03 | Q-L02 |
| 3 | new | L03 | ST04 | Q-L03 |
| 4 | new | L04 | ST05 | Q-L04 |
| 5 | buffer | — (repetitions of ST01–ST05, redo failed checks) | ST01–ST05 | — |
| 6 | new | L05 | ST06 | Q-L05 |
| 7 | review | — | ST01–ST06 | W1-review |
| 8 | new | L06 | ST07 | Q-L06 |
| 9 | new | L07 | ST08, ST09 | Q-L07 |
| 10 | new | L08 | ST10 | Q-L08 |
| 11 | buffer | — (repetitions; weakest of ST05–ST10) | ST05–ST10 | — |
| 12 | new | L09 | ST11 | Q-L09 |
| 13 | new | L10 | ST12 | Q-L10 |
| 14 | review | — | ST07–ST12 (+ ST02, ST03, ST06 cumulative) | W2-review |
| 15 | new | L11 | ST13 | Q-L11 |
| 16 | new | L12 | ST14, ST15 | Q-L12 |
| 17 | new | L13 | ST16 | Q-L13 |
| 18 | buffer | — (repetitions; weakest of ST11–ST16) | ST11–ST16 | — |
| 19 | new | L14 | ST17 | Q-L14 |
| 20 | review | — | ST13–ST17 (+ ST07, ST10, ST12 cumulative) | W3-review |
| 21 | exam | — | ST01–ST17 | final |

Buffer days: no new material. The teacher runs `progress.py due`, re-teaches the
lowest-accuracy subtopics (or a remedial `L##R` lesson if one exists), and lets the student
re-attempt failed code exercises. If nothing is due, the student does the lesson's
"stretch" exercise (any unanswered check question) or reads ahead in the next lesson.

## Assessment policy
- **Check questions** (in each lesson, 5–6): formative, hints allowed (score capped at 0.5).
- **Lesson quizzes** `Q-L##` (6–7 questions, ≥ 1 code exercise): end of each lesson day.
- **Weekly reviews** W1 (day 7, 16 q), W2 (day 14, 20 q), W3 (day 20, 20 q): weight-proportional, ≥ 2 code exercises each.
- **Final** (day 21, 35 q): every subtopic ≥ 2 questions, ≥ 5 code exercises, ≈ 30 % d1 / 50 % d2 / 20 % d3.
- **Pass mark 70 %** on every quiz/exam. Mastery and repetition rules: see the `progress-tracking`
  skill (`repetitions_required = ceil(5 × (1 − recent_accuracy))`, due repetitions before new material).
- **Code questions** are compiled and run on submission; the teacher still grades with the rubric
  (idiom and safety count, not only matching output). A program that matches the output but
  keeps the C idiom the question asked to replace (manual `free`, C cast, `#define` constant, …) earns at most 0.5.
- Planned question bank: 262 distinct questions (78 check + 93 quiz + 56 review + 35 final); every subtopic ≥ 10.

## Weak areas / flagged subtopics
Research ran 2 rounds; the remaining gaps are handled as follows (open requests RR-001…RR-004 in `research_requests.md`; the course does not wait for them).

| Area | Subtopic | Status | How the course handles it |
|---|---|---|---|
| C ABI & struct layout (standard-layout / trivially copyable, exceptions through C frames) | ST16 (also ST15) | thin — no source | L13 teaches only what S012/S002/S001 support: `extern "C"` changes *linkage* (name, no overloading), not layout or semantics; wrap C APIs; C++ class with virtuals/non-trivial members cannot be passed to C as a plain struct. Layout rules and "exceptions must not cross C frames" appear as a short **[unsourced]** caution box with no exam questions. |
| clang-tidy, MSVC `/W4`, `/permissive-`, `/fsanitize=address` | ST15 | not covered | L12 teaches GCC/Clang flags (S019, S032) and ASan/UBSan/TSan (S018, S025). MSVC equivalents are mentioned in one **[unsourced]** sentence; no questions on MSVC/clang-tidy flags. |
| Devirtualization nuances (LTO, speculative devirt, cost numbers) | ST12 | S029 (B), S030 (C, 2021 behaviour) | Taught qualitatively: "compilers *may* devirtualize when the dynamic type is provable; `final` helps" (S029, corroborated by S030). No cycle counts, no compiler-specific claims in questions. The S002 vs S017 cost-counting difference is noted, not tested. |
| `std::string` API, `std::span` examples, ranges library | ST08, ST09, ST10 | thin | Only the basic `std::string` API backed by S004/S008 is taught; `span` taught as "pointer + length" (S001 P.6, S008). Ranges library mentioned in one sentence, no questions. |
| Exceptions vs value-based errors (conflict S004/S005 vs S001 E.25–28/S014/S027) | ST13 | conflict | Taught as a design decision; questions ask for justification, never assert one policy is universally correct. `std::expected` is C++23 — shown as non-runnable fragments only. |
| Items flagged "corroborate" in sources | various | — | `unique_ptr` size, C++20 designated-initializer rules, `std::function` allocation, `optional<T&>`: may be mentioned with **[unsourced]** but never tested. |
