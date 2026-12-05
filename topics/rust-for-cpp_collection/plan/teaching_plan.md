# Rust for C/C++ Programmers: 18-day plan (intermediate, 75 min/day)

Audience: experienced C and C++ programmers (RAII, templates, smart pointers, `std::thread`, raw
pointers, CMake) with no Rust. The course skips programming basics and maps every Rust concept to its
C/C++ counterpart. It follows the user's outline (four modules, each with a lab), built mainly on
Comprehensive Rust [S001, S002] and Microsoft's *Rust for C/C++ Programmers* [S003, S004], with the
official Book, Reference, std docs and Edition Guide as the authority for exact rules [S005, S009,
S010, S011].

**Toolchain:** rustc/cargo/clippy 1.100.1 stable, `x86_64-pc-windows-msvc`, **edition 2024**. The
Study App's Run button is plain `rustc --edition 2024 -C debuginfo=0 -C opt-level=0 main.rs`: one file,
std only, `fn main` required, 5 s limit. At opt-level 0, debug assertions and overflow checks are on
[S026]. Cargo, Clippy, `cargo test`, `--emit asm` and C linking run as **evidence labs** in a throwaway
folder `%USERPROFILE%\rust-labs\lab-<n>`. Miri is not installed (it needs nightly), so it is
concept-only [S025].

Modules:
- **M1** Compile in 10 minutes: Cargo and syntax habits rewired (L01–L03, Lab 0 + Lab 1).
- **M2** Ownership, borrowing and smart pointers (L04–L08, Lab 2, W1).
- **M3** Data modeling, polymorphism and errors (L09–L12, Lab 3).
- **TE** Code organization, testing and the ecosystem (L13–L14, Lab T + Lab E, W2).
- **M4** Concurrency, `unsafe` and C/C++ interop (L15–L17, Lab 4).
- **CAP** Capstone: port a C++ ring buffer to idiomatic Rust (L18, final).

Three teaching tips from the outline run through every lesson:
1. **Compiler errors are the curriculum.** Many items start from a real `rustc` error. Every
   error code in a key was probed with the course toolchain.
2. **Show the zero overhead** with `size_of` comparisons that the language guarantees, and once
   with the assembly.
3. **No doubly linked list early.** Graph-shaped data uses arenas and indices, or `Weak`.

## Learning goals
By day 18 the student can:
1. Create, build, check, test, format and lint a Cargo project. Explain Cargo.toml vs Cargo.lock,
   crates and editions, and why there are no headers (ST01).
2. Rewire C/C++ syntax habits: immutable `let`, shadowing, exact-size integers with no promotion,
   overflow that panics or wraps but is never UB, `as` vs `TryFrom`, and blocks, `if`, `loop` and
   `match` as expressions (ST02).
3. Predict moves, copies and clones, and explain why a moved-from Rust variable is unusable while a
   moved-from C++ object is not (ST03). Choose between `String`/`&str`, `Vec`/`&[T]`/arrays as
   replacements for `std::string`/`string_view`/`char*`/`span` (ST04).
4. Predict drop order and use `Drop`, `mem::take`/`replace` the way you use destructors and RAII
   (ST05).
5. Apply aliasing XOR mutation to predict and fix borrow errors (E0499, E0502, E0505, E0506, E0507,
   E0596), including iterator invalidation (ST06).
6. Read and write lifetime annotations, apply the three elision rules, and diagnose dangling references
   and temporaries under the edition-2024 rules (E0106, E0515, E0597, E0716) (ST07).
7. Map `unique_ptr`/`shared_ptr`/`weak_ptr` to `Box`/`Rc`/`Arc`/`Weak` (ST08), and prove zero overhead
   with guaranteed layout facts (ST09).
8. Use `Cell`, `RefCell` and `OnceCell` and know where each one checks (ST10). Model cyclic and graph
   data with `Weak` or arenas (ST11).
9. Replace classes and inheritance with structs, `impl` and traits, and the C++ casts with
   `From`/`TryFrom`/`as` (ST12). Choose generics, `impl Trait` or `dyn Trait`, and explain how trait
   bounds differ from templates and concepts (ST13).
10. Model data with enums and exhaustive patterns instead of `std::variant` and `nullptr` (ST14).
    Handle errors with `Result` and `?` instead of exceptions or errno (ST15).
11. Use closures and iterator pipelines in place of lambdas and STL algorithms (ST16).
12. Organize code with modules and visibility, `#[cfg]` and `macro_rules!` instead of headers and the
    preprocessor (ST17). Write unit, integration and doc tests (ST18).
13. Use profiles, features, workspaces and Clippy, and reason about performance without guessing
    (ST19).
14. Write data-race-free threaded code: `spawn` and `scope`, `Send`/`Sync`, `Arc<Mutex<T>>`, channels,
    atomics mapped to the C++ memory model (ST20).
15. Write small, sound `unsafe` behind a safe API, and know what `unsafe` does not switch off (ST21).
    Call C from Rust and Rust from C with the edition-2024 FFI syntax, and choose between bindgen,
    cbindgen and cxx (ST22).
16. Port a C++ component to idiomatic Rust and review it against the API guidelines (ST23).

## Schedule
18 new-material days, one lesson per day, with no separate review or buffer days (user-approved). The
daily repetition slot takes their place. A normal day is about 50 min of lesson (lab included), 10 min
of quiz and 15 min of repetitions that the teacher picks from `progress.py due`. Due repetitions come
before new material.

| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02 | Q-L01 |
| 2 | new | L02 | ST02, ST03 | Q-L02 |
| 3 | new | L03 | ST04 (Lab 1: ST02–ST04) | Q-L03 |
| 4 | new | L04 | ST05 | Q-L04 |
| 5 | new | L05 | ST06 | Q-L05 |
| 6 | new | L06 | ST07 (Lab 2: ST03, ST06, ST07) | Q-L06 |
| 7 | new | L07 | ST08, ST09 | Q-L07 |
| 8 | new | L08 | ST10, ST11 | Q-L08, W1-review |
| 9 | new | L09 | ST12 | Q-L09 |
| 10 | new | L10 | ST13 | Q-L10 |
| 11 | new | L11 | ST14, ST15 | Q-L11 |
| 12 | new | L12 | ST16 (Lab 3: ST12, ST14–ST16) | Q-L12 |
| 13 | new | L13 | ST17, ST18 | Q-L13 |
| 14 | new | L14 | ST19 (+ ST09) | Q-L14, W2-review |
| 15 | new | L15 | ST20 | Q-L15 |
| 16 | new | L16 | ST21 | Q-L16 |
| 17 | new | L17 | ST22 (Lab 4: ST21, ST22) | Q-L17 |
| 18 | new | L18 | ST23 (+ ST11) | final |

Day plans:
- **Normal day:** lesson ~50 (lab days 3, 6, 12, 17: theory ~25 + lab ~25), quiz ~10, repetitions ~15.
- **Days 8 and 14:** a shorter lesson ~30, quiz ~7, weekly review ~25 (14 items, 2 code), repetitions ~13.
- **Day 18:** no repetition block. The capstone L18 takes ~30 (scaffolded port with starter code), then
  the final ~45 (46 items). Q-L18 (5 items) is post-course practice, not timed on day 18. Due
  repetitions move to the next session. If the capstone overruns, the final is taken as a second
  sitting the same day; it is never shortened.

## Assessment policy
- **Check questions** in every lesson (4, or 5 in L01): formative, hints allowed (score capped at
  0.5). Lab lessons include lab items. Evidence items appear **only** here.
- **Lesson quizzes** `Q-L##`: 5 items, or 7 on the two-subtopic days L01, L02, L07, L08, L11 and L13.
  Each quiz has at least one Rust code exercise (Q-L18's extends the capstone).
- **Weekly reviews:** W1 (day 8, ST01–ST11, 14 items) and W2 (day 14, mainly ST12–ST19, 14 items).
  Each has 2 code exercises and no evidence items. Questions per subtopic follow the weights.
- **Final** (day 18, 46 items): exactly 2 per subtopic, 3 code exercises that change a few lines,
  ≥ 40 quick items, ≈ 30 % d1 / 50 % d2 / 20 % d3. 46 is above the skill's 20–40 range because
  "≥ 2 per subtopic" with 23 subtopics needs it.
- **Pass mark 70 %** on every quiz and exam. Mastery and repetition rules come from the
  `progress-tracking` skill.
- **Rust code questions** (`language: rust`): a single file with `fn main`, std only, edition 2024,
  deterministic stdout. They run on submission, and the teacher still grades with the rubric:
  idiom, ownership, no needless `clone()`/`unsafe`/`unwrap`. Exams don't show "output matches"
  before submission.
- **"Does this compile? If not, why?"** items state "edition 2024". They ask for the error code
  (probe-verified) or, for the 2024 errors without a code, for the rule or lint name. The failing
  code is shown as a `text` block, so the app never offers to run it.
- **Evidence labs** (Lab 0, Lab 1 optional part, Lab T, Lab E, Lab 4 evidence part): the student
  pastes commands, output excerpts and a 2–4 sentence interpretation. They are graded with the
  1 / 0.5 / 0 lab rubric in `lesson_specs.md`.
- Question bank: **249 distinct questions**: 73 lesson checks (6 of them evidence items: L01-Q5,
  L03-Q4, L13-Q4, L14-Q3, L14-Q4, L17-Q4) + 102 quiz + 14 W1 + 14 W2 + 46 final. Every subtopic
  has ≥ 8 (minimum 9); see `lesson_specs.md` → *Question totals*. `validate --run-code` compiles and
  runs **85 programs** (worked examples, lab cores and code-question solutions): 0 problems.

## Weak areas / flagged subtopics
| Area | Subtopic | Status | How the course handles it |
|---|---|---|---|
| Integer overflow wording: "defined" (S001) vs "implementation-defined" (S018) | ST02 | conflict, resolved | Teach S010 + S021 + S026: with debug assertions (the Run button, Cargo `dev`) overflow **must panic**; without them it wraps (two's complement); never UB; `MIN / -1` always checked; constant overflow is the deny lint `arithmetic_overflow`. Only "never UB" and "panics in Run/dev, wraps in release" are tested. |
| `as` "exactly like C" (S018) | ST02, ST12 | conflict, resolved | Teach S010: int-to-int truncates or extends, float-to-int saturates (NaN → 0). Probe-verified values are gradable. The S018 claim is a distractor only. |
| FFI syntax: 2021 forms in S003, S008, S018 | ST22 | conflict, resolved | Only `unsafe extern "C"` and `#[unsafe(no_mangle)]` are written. The old form appears once, labelled "older code". |
| Lock guard in `if let` (S017, 2021 semantics) | ST20, ST07 | conflict, resolved | Teach the 2024 rule [S011]. Deadlock programs are Try-it or prediction only. The habit "bind the guard with its own `let`" is taught. |
| Drop order: fields vs C++ members | ST05 | partly sourced | Rust order (variables reverse, fields in declaration order) is tested [S010]. The C++ member order is prose only (RR-001 a). |
| Traits vs C++20 concepts | ST13 | conflict, resolved | "Similar purpose, different checking model" [S001] [C++: cpp-for-c-programmers/S010]. "Nearly identical" (S004) is a distractor only. |
| Miri | ST21 | platform gap | Concept-only: not installed (nightly). Teach S025: it errors on foreign calls; it doesn't "skip" them. |
| Benchmarking | ST19 | thin | Concept only: measure release builds; `#[bench]` is nightly (E0554); criterion is a crate. No timing is ever graded. |
| Layout numbers | ST09, ST22 | observed vs guaranteed | Only guaranteed facts are graded, printed as comparisons or `repr(C)` sizes. Observed values (`Option<u32>` = 8, fat pointer = 16, `String` = 24) are notes "on this course's x86_64 rustc 1.100.1". |
| Panic output | all | non-deterministic | Never graded: the thread id in the panic message changes every run. Panicking programs are Try-it only. |
| Concurrency output | ST20 | non-deterministic | Only totals, joins, sorted channel results and atomic totals are graded. |
| Moved-from C++ state, member destruction order, guaranteed copy elision | ST03, ST05 | unsourced C++ side (RR-001 a, d, e) | Prose only, never tested. |
| Capstone component | ST23 | synthesis | Original code, verified by `validate --run-code`; VecDeque/HashMap facts from S027. |
| `cxx`, `bindgen`, `cbindgen`, `thiserror`, `anyhow`, `proptest` | ST15, ST18, ST22 | crates | Concept-only. Named and compared; no runnable code. |
