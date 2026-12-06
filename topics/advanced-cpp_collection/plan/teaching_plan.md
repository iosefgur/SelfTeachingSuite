# Advanced C++ — 14-day plan (intermediate to advanced, 45 min/day)

Audience: programmers who finished `cpp-for-c-programmers` (RAII, basic move semantics, smart pointers,
templates and concepts basics, lambdas, exceptions, `std::thread` basics). This course goes one level deeper
into modern C++ (value categories to coroutines), then applies it to design patterns and idioms, and ends with
a condensed two-day concurrency block. The in-depth concurrency course is `cpp-concurrency`; lessons L10–L11
point there instead of going deep.

Toolchain: every runnable program must compile cleanly with **MSVC `/std:c++20 /W4 /EHsc /permissive-`**
(the only compiler installed for the Study App's Run button) and stay portable to GCC/Clang `-std=c++20`.
C++23 features (`std::generator`, `std::ranges::to`, `views::zip`/`enumerate`, `std::expected`,
`std::move_only_function`, deducing `this`, `std::print`) are **previews only**: `text` blocks or
fragments without `main`, never in code questions or graded runnable programs.

Modules: **Block 1** modern C++ in depth (L01–L06, L07 first half) · **Block 2** design patterns and idioms
(L07–L09) · **Block 3** concurrency, condensed (L10–L11).

Subtopic IDs map one-to-one onto the research drafts: `ST## = D##` (see `subtopics.json`, field `draft`).

## Learning goals
By day 14 the student can:
1. Classify expressions by value category, predict which overload or special member runs, write noexcept moves and return locals without pessimising elision (ST01).
2. Write forwarding wrappers with `T&&` + `std::forward`, tell forwarding references from rvalue references, and avoid the greedy forwarding constructor (ST02).
3. Choose between the rule of zero, three and five; implement swap and copy-and-swap; explain when implicit moves disappear (ST03).
4. State and achieve the no-throw, strong and basic exception-safety guarantees (ST12).
5. Write variadic templates with folds and CTAD deduction guides; move work to compile time with `constexpr`, `consteval`, `constinit` and `if constexpr` (ST04, ST06).
6. Rewrite SFINAE code with concepts, use type traits, and build lazy range pipelines with projections while avoiding dangling (ST05, ST07).
7. Explain the coroutine machinery (frame, promise, handle, awaiter) and write a C++20 generator by hand (ST08).
8. Pick the right polymorphism tool — virtual, CRTP, `variant` + `visit`, `std::function`/`std::any` or hand-written type erasure — and justify the choice (ST09, ST10).
9. Design interfaces that state ownership and errors in their types, use strong types and pimpl, and apply adapter, decorator, bridge and proxy in modern form (ST13, ST15).
10. Implement factory, builder, strategy, command, observer, state and variant-based visitor without raw owning pointers, and explain why singletons are a last resort (ST14, ST16).
11. Use ScopeGuard, NVI and policy-based design, and back containers with `std::pmr` resources (ST17, ST11).
12. Write correct short concurrent programs: `jthread` + `stop_token`, `scoped_lock`, predicate waits, futures, atomics and a small thread pool (ST18–ST23).

## Schedule
A `new` day is ≈ 10 min of due repetitions (from `progress.py due`, always first), ≈ 27 min lesson + check
questions, ≈ 8 min lesson quiz. The `review` day has no new material. Exam days have no lesson.

| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02 | Q-L01 |
| 2 | new | L02 | ST03, ST12 | Q-L02 |
| 3 | new | L03 | ST04, ST06 | Q-L03 |
| 4 | new | L04 | ST05, ST07 | Q-L04 |
| 5 | review | L01, L02, L03, L04 | ST01, ST02, ST03, ST12, ST04, ST06, ST05, ST07 | |
| 6 | new | L05 | ST08 | Q-L05 |
| 7 | new | L06 | ST09, ST10 | Q-L06 |
| 8 | exam | L01, L02, L03, L04, L05, L06 | ST01, ST02, ST03, ST04, ST05, ST06, ST07, ST08, ST09, ST10, ST12 | W1-review |
| 9 | new | L07 | ST13, ST15 | Q-L07 |
| 10 | new | L08 | ST14, ST16 | Q-L08 |
| 11 | new | L09 | ST17, ST11 | Q-L09 |
| 12 | new | L10 | ST18, ST19, ST20 | Q-L10 |
| 13 | new | L11 | ST21, ST22, ST23 | Q-L11 |
| 14 | exam | L01, L02, L03, L04, L05, L06, L07, L08, L09, L10, L11 | ST01, ST02, ST03, ST04, ST05, ST06, ST07, ST08, ST09, ST10, ST11, ST12, ST13, ST14, ST15, ST16, ST17, ST18, ST19, ST20, ST21, ST22, ST23 | final |

Split: 11 new days (79 %), 1 review day, 2 exam days. The pacing table suggests ≈ 70 % new material for 8–14
days; 23 subtopics at 45 min/day do not fit in 10 lessons without overloading, so the week-2 review day is
replaced by the W1 exam on day 8 (itself a review) and by the daily repetition slot.

### Day notes
- **Day 5 (review):** 45 min of repetitions for L01–L04, ordered by `progress.py due`; if nothing is due, the
  teacher picks unseen check/quiz items of the weakest of ST01–ST07/ST12. Buffer for a lesson that ran over.
- **Day 6 (L05, coroutines):** single-subtopic but dense; ≈ 33 min lesson, short quiz (5).
- **Day 8 (W1-review):** 18 questions over ST01–ST10 and ST12, weighted by `weight`; ≈ 35 min + 10 min repetitions.
- **Days 12–13 (concurrency):** recap of `cpp-for-c-programmers` ST17 in ≤ 3 min; each lesson ends with a
  pointer to the matching `cpp-concurrency` lessons. Racy behaviour is taught through prediction and
  spot-the-bug questions only, never through printed interleavings.
- **Day 14 (final):** 46 questions (2 per subtopic; the skill's 40-item cap gives way to the "every subtopic ≥ 2"
  rule). No lesson and no repetition block that day; ≈ 60 min. At least 70 % of the items are quick
  (mcq, true-false, short); the 4 code items ask for short edits of a given program. Due repetitions move to
  the next session.

## Assessment policy
Check questions in every lesson, a quiz per lesson (`Q-L##`), one weekly review (`W1-review`, day 8), and the
final (`final`, day 14). Pass mark 70 %. Mastery rules and repetition counts: see the progress-tracking skill
(`repetitions_required = ceil(5 × (1 − recent_accuracy))`). Code questions are compiled and run on submission;
the teacher still grades by rubric (idiom, ownership, exception safety, not just output). Exam output hints are
never shown before submission. Question totals per subtopic: see `lesson_specs.md` → *Question totals*
(every subtopic ≥ 8 distinct items).

## Weak areas / flagged subtopics
- **ST07 Ranges, ST08 Coroutines** — thin (reference pages only / two sources). Researcher is adding tutorial
  sources (S017+, pending). Until they land, lessons teach only what S009/S010 state; no test item may rest on
  a claim found in neither.
- **ST04 Variadic/CTAD, ST06 compile-time** — reference-only (S008); tutorial examples S017+ pending.
- **ST11 PMR** — reference-only (S012); S006's link is inferred from file names. Weight 1, half a lesson; S017+ pending.
- **ST14 Singleton** — the thread-safe initialisation of function-local statics needs a docs citation (RR-001);
  until then it is taught as `[unsourced]` and not tested.
- **ST13 API design** — ABI stability and strong types rest on S013/S014 only (RR-002).
- **ST16 Observer lifetimes** and **ST17 ScopeGuard** — repo READMEs / file names (S004–S006) are never the sole
  source of a tested claim (RR-003, RR-004).
- Repositories S004–S006: ideas and vocabulary only; **no code copied** (S005 has no recognised licence).
