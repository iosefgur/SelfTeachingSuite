# Rust for C/C++ Programmers: Lesson & Exam Specs (brief for writers)

Read first:
- `.claude/skills/curriculum-design/SKILL.md`;
- `plan/subtopics.json` (`authoring_rules` are binding);
- `plan/teaching_plan.md` → *Weak areas*;
- `index.md` → *Analyst decisions* (conflicts 1–17, probe results).

This file says **what** to write; the skill says **how** it must look.

## Writer conventions

### Files and IDs
- Lessons: `plan/lessons/L##-<slug>.md`. Exams: `plan/exams/Q-L01.md` … `Q-L18.md`, `W1-review.md`,
  `W2-review.md`, `final.md`.
- IDs: lesson checks `L03-Q1…`, quizzes `Q-L03-1…`, reviews `W1-Q1…`/`W2-Q1…`, final `F-Q1…`.
  Never reuse an ID or copy a question; re-use an idea only with new code or data.
- Lessons keep `answer`/`grading` inline. Exams put them only in `## Answer Key`, along with `solution`.
- Every lesson starts under the front matter with an H1 and the line
  `> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]`.

### Question types and difficulty
- ≤ 40 % mcq per file. Use true-false, short (with `accept:`), explain and exercise.
- Difficulty: d1 = recall or recognise a mapping or rule; d2 = predict output, find the error, apply;
  d3 = design, diagnose several interacting rules, or argue a trade-off.
- Item kinds:
  - **Does this compile?** Always says "edition 2024". The code goes in a ```` ```text ```` block
    (never `rust`: lesson `rust` blocks are compiled by `validate`, and a Try-it button would give the
    answer away). The key names the error code from the verified list below, or the rule/lint for the
    2024 errors that have no code, plus the gist and a fix.
  - **Predict the output:** code in a `text` block. The key's output is probe-verified.
  - **C++ → Rust mapping:** mcq or short.
  - **Code exercise:** `language: rust`, `starter`, `expected`, `solution` (see below).
  - **Evidence:** lab lessons only (see the lab protocol).

### Verified error codes (rustc 1.100.1, edition 2024, probed 2026-12-04/05)
E0382 (use after move, loop move, FnOnce twice), E0384, E0596, E0499, E0502 (push while borrowed, push
in `for`, closure capture then read), E0505, E0506, E0507, E0597, E0716, E0106 (fn return and struct
field), E0515, E0373, E0277 (Rc not Send, RefCell not Sync, `?` in `()` main, `str` indexed by
integer, i32 + i64 together with E0308), E0308, E0004, E0133, E0072, E0599, E0038, E0117, E0369,
E0184, E0040, E0554.
Without a code: `arithmetic_overflow` (deny lint), `static_mut_refs` (deny lint), "extern blocks must be
unsafe", "unsafe attribute used without unsafe", "cannot mutably bind by value within an
implicitly-borrowing pattern". Any further code must come from a probe through the runner.

### Rust code rules (binding)
- Runnable blocks and `solution`s are complete programs with `fn main`, std only, edition 2024, no
  warnings, deterministic stdout, < 5 s.
- `expected` = stdout only. Never grade stderr, panic messages (they carry a per-run thread id), thread
  order, timings, addresses or observed-only sizes. Graded layout output is a comparison
  (`size_of::<Option<&u8>>() == size_of::<&u8>()` → `true`) or a `repr(C)`/primitive size.
- Panicking or deadlocking programs are Try-it/prediction only. A lesson `rust` block that panics on
  purpose says so in a comment above it.
- Before L09, traits appear only as `derive` and `impl Drop`. Before L11, `Option`/`Result`/enums
  appear only in shallow forms (match on `Some`/`None`/`Ok`/`Err`, `if let`, `unwrap`/`expect`).
- No doubly linked list exercise anywhere.
- Fragments that aren't complete programs go in `text` blocks (or `rust` without `fn main`, which
  validate skips, but prefer `text` in questions).
- Code rubric (default): 1 = correct output and idiomatic ownership (no needless `clone`, `unsafe` or
  `unwrap` on fallible input); 0.5 = correct output but a non-idiomatic shortcut the item forbids, or a
  minor error; 0 = wrong output, doesn't compile, or works around the point (e.g. `unsafe` to dodge
  the borrow checker).

### Citations and copyright
- Every factual claim cites `[S0xx]`. C++-side facts cite the sibling collection in its own bracket,
  `[C++: cpp-for-c-programmers/S008]`, never inside an `[S…]` group. RR-001 (a), (d), (e) facts are
  prose only and never tested.
- Comprehensive Rust (S001/S002) and Microsoft (S003/S004) may be adapted with attribution; our text
  and code stay our own. S017: summarize only. S006 quizzes: never copied. Rustlings (S013): style only.
- Version numbers are notes only (S012), except "edition 2024 = Rust 1.85" and "let chains are
  edition-2024 only".

### Lab protocol (evidence parts)
- Folder: `%USERPROFILE%\rust-labs\lab-<n>` (PowerShell), outside the repository, deleted afterwards
  (`Remove-Item -Recurse -Force`).
- Each lab section `## Lab N: <title>` has: time, prerequisites, setup, numbered steps with the
  expected observation, **Evidence to paste**, and cleanup.
- Evidence items: `exercise`/`explain`, d2–d3, no code fields; list (a), (b), (c); the key says what
  genuine evidence looks like.
- **Lab rubric:** 1 = every listed item present, genuine (consistent paths, `rustc 1.100.1`, outputs
  that match each other) and interpreted correctly (names the mechanism); 0.5 = evidence incomplete,
  or the interpretation is missing or partly wrong; 0 = missing, inconsistent or fabricated evidence.
- Runnable lab cores (Lab 1, 2, 3, 4 core, Capstone) are normal code exercises.

### Lesson shape
Front matter (`minutes: 60`) · H1 + toolchain line · Objectives · Theory (4–6 `###` sections, each
ending with `▶ Check: L##-Q#`) · Worked examples (complete `rust` programs) · Common misconceptions ·
Summary (5 bullets) · Lab (if any) · Check questions.

---

## Per-lesson specs

| Lesson | File | Subtopics | Lab | Key content (sources) | Checks | Quiz |
|---|---|---|---|---|---|---|
| L01 | `L01-cargo-and-syntax-habits.md` | ST01, ST02 | Lab 0 (evidence) | Cargo vs CMake/vcpkg, Cargo.toml/lock, check/build/run/test/fmt/clippy, editions, rustc defaults; `let`/`mut`, shadowing, `const`/`static`, exact-size ints, no promotion, overflow, `as` (S001, S003, S005, S010, S011, S021, S022, S026) | 5: ST01 3 (1 evidence), ST02 2 (1 code) | 7: ST01 3, ST02 4 (1 code) |
| L02 | `L02-expressions-and-moves.md` | ST02, ST03 | – | blocks/`if`/`loop`/`match` as expressions; Option/Result preview; move by default vs `std::move`, `Copy`/`Clone`, E0382, E0184 (S001, S003, S005, S007, S016) | 4: ST02 2, ST03 2 (1 code) | 7: ST02 3, ST03 4 (1 code) |
| L03 | `L03-strings-slices-vec.md` | ST04 | Lab 1 (runnable + optional evidence) | `String`/`&str`/`char*`/`string_view`, UTF-8, `&[T]` vs `span`, arrays, `Vec`, bounds checks, `get` (S001, S003, S004, S005, S018, S027) | 4: ST04 4 (Lab 1 core code + 1 evidence) | 5: ST04 5 (1 code) |
| L04 | `L04-ownership-and-drop.md` | ST05 | – | scope drop, drop order, overwrite drops, moved values not dropped, rule of 3/5/0, `mem::take/replace`, leaks are safe (S005, S007, S010, S016, S024) | 4: ST05 (1 code) | 5: ST05 (1 code) |
| L05 | `L05-borrowing.md` | ST06 | – | `&T`/`&mut T`, aliasing XOR mutation, NLL, R/W/O permissions, E0499/0502/0505/0506/0507/0596, iterator invalidation (S005, S006, S014, S001) | 4: ST06 (1 code) | 5: ST06 (1 code) |
| L06 | `L06-lifetimes-and-bug-zoo.md` | ST07 (+ ST03, ST06) | Lab 2 (runnable) | dangling refs, annotations, 3 elision rules, struct refs, `'static`, 2024 temporaries (S005, S010, S011, S014) | 4: ST07 2, ST03 1, ST06 1 (Lab 2 code) | 5: ST07 (1 code) |
| L07 | `L07-smart-pointers-and-layout.md` | ST08, ST09 | – | `Box`/`Rc`/`Arc`/`Weak`/`Deref`, E0072; NPO, fat pointers, repr(Rust) reordering, ZSTs (S001, S005, S009, S010, S016) | 4: ST08 2, ST09 2 | 7: ST08 4, ST09 3 (1 code) |
| L08 | `L08-interior-mutability-and-graphs.md` | ST10, ST11 | – | `Cell`/`RefCell`/`OnceCell`/`LazyCell`, ladder to Mutex; `Rc<RefCell>` + `Weak` tree, arenas, why no DLL (S003, S009, S015, S017, S027) | 4: ST10 2, ST11 2 | 7: ST10 4, ST11 3 (1 code) |
| L09 | `L09-structs-traits-conversions.md` | ST12 | – | `impl`, `self` forms, constructors, traits, defaults, derive, orphan rule E0117, operators, `From`/`TryFrom`, casts map, composition, Deref anti-pattern (S001, S002, S004, S005, S007, S023, S024) | 4: ST12 (1 code) | 5: ST12 (1 code) |
| L10 | `L10-generics-and-dispatch.md` | ST13 | – | monomorphization, bounds/`where`, E0369, `impl Trait`, `dyn Trait`, vtables, E0038, upcasting, enum vs dyn vs generic (S001, S004, S005, S010) | 4: ST13 (1 code) | 5: ST13 (1 code) |
| L11 | `L11-enums-patterns-errors.md` | ST14, ST15 | – | enums vs `variant`, E0004, patterns, `let else`, let chains, 2024 match ergonomics; `Result`, `?`, `From` in `?`, custom errors, `Box<dyn Error>`, panic vs Result (S001, S003, S004, S005, S009, S011) | 4: ST14 2, ST15 2 | 7: ST14 4, ST15 3 (1 code) |
| L12 | `L12-closures-iterators-lab3.md` | ST16 (+ ST15) | Lab 3 (runnable) | capture modes, `move`, `Fn*`, `iter`/`iter_mut`/`into_iter`, adapters, laziness, zero-cost (S001, S004, S005, S007) | 4: ST16 3, ST15 1 (Lab 3 code) | 5: ST16 (1 code) |
| L13 | `L13-modules-macros-testing.md` | ST17, ST18 | Lab T (evidence) | modules, `pub(crate)`, `use`, `#[cfg]`, `macro_rules!`; `#[test]`, `tests/`, doc tests, `should_panic` (S001, S004, S005, S008) | 4: ST17 2, ST18 2 (1 evidence) | 7: ST17 4, ST18 3 (1 code) |
| L14 | `L14-ecosystem-and-performance.md` | ST19 (+ ST09) | Lab E (evidence) | SemVer, features, workspaces, profiles, Clippy groups, `[lints]`, API guidelines, measuring, `--emit asm` (S005, S021, S022, S023, S026) | 4: ST19 3 (2 evidence), ST09 1 | 5: ST19 (1 code) |
| L15 | `L15-concurrency.md` | ST20 | – | spawn/move E0373, scope, Send/Sync E0277, Arc<Mutex>, poisoning, RwLock, Condvar, mpsc, atomics/Ordering vs C++, 2024 guard scopes (S002, S003, S005, S009, S011, S016, S017) | 4: ST20 (1 code) | 5: ST20 (1 code) |
| L16 | `L16-unsafe.md` | ST21 | – | five capabilities, raw pointers, `&raw`, UB list, safe abstraction, `unsafe_op_in_unsafe_fn`, `static_mut_refs`, `unsafe impl Send`, Miri (S001, S005, S010, S011, S016, S025) | 4: ST21 (1 code) | 5: ST21 (1 code) |
| L17 | `L17-ffi-and-interop.md` | ST22 (+ ST21) | Lab 4 (runnable core + evidence) | `repr(C)`, `unsafe extern "C"`, `safe fn`, `#[unsafe(no_mangle)]`, `CStr`/`c""`, callbacks, `Option<extern fn>`, `C-unwind`, bindgen/cbindgen/cxx (S002, S005, S009, S010, S011, S016, S019, S020) | 4: ST22 4 (1 code, 1 evidence) | 5: ST22 (1 code) |
| L18 | `L18-capstone-ring-buffer.md` | ST23 (+ ST11) | Capstone (runnable) | C++ ring buffer → `RingBuffer<T>`; idiom map; API guidelines; VecDeque note; LRU stretch (S003, S004, S007, S015, S023, S024, S027) | 4: ST23 3 (capstone code), ST11 1 | 5: ST23 (practice) |

## Review exams

### W1-review: day 8 (`exams/W1-review.md`, 14 items, 2 code)
ST01 1 · ST03 2 · ST04 1 · ST05 2 · ST06 2 · ST07 2 · ST08 1 · ST09 1 · ST10 1 · ST11 1.

### W2-review: day 14 (`exams/W2-review.md`, 14 items, 2 code)
ST12 2 · ST13 2 · ST14 2 · ST15 2 · ST16 2 · ST17 1 · ST18 2 · ST19 1.

### Final: day 18 (`exams/final.md`, 46 items, 3 code)
Two per subtopic ST01–ST23, ≥ 40 quick items, ≈ 14 d1 / 23 d2 / 9 d3.

## Question totals per subtopic (planned)
| Subtopic | Checks | Quizzes | W1 | W2 | Final | Total |
|---|---|---|---|---|---|---|
| ST01 | 3 | 3 | 1 | – | 2 | **9** |
| ST02 | 4 | 7 | – | – | 2 | **13** |
| ST03 | 3 | 4 | 2 | – | 2 | **11** |
| ST04 | 4 | 5 | 1 | – | 2 | **12** |
| ST05 | 4 | 5 | 2 | – | 2 | **13** |
| ST06 | 5 | 5 | 2 | – | 2 | **14** |
| ST07 | 2 | 5 | 2 | – | 2 | **11** |
| ST08 | 2 | 4 | 1 | – | 2 | **9** |
| ST09 | 3 | 3 | 1 | – | 2 | **9** (at risk: L07 + L14) |
| ST10 | 2 | 4 | 1 | – | 2 | **9** (at risk) |
| ST11 | 3 | 3 | 1 | – | 2 | **9** (at risk: L08 + L18) |
| ST12 | 4 | 5 | – | 2 | 2 | **13** |
| ST13 | 4 | 5 | – | 2 | 2 | **13** |
| ST14 | 2 | 4 | – | 2 | 2 | **10** |
| ST15 | 3 | 3 | – | 2 | 2 | **10** |
| ST16 | 3 | 5 | – | 2 | 2 | **12** |
| ST17 | 2 | 4 | – | 1 | 2 | **9** |
| ST18 | 2 | 3 | – | 2 | 2 | **9** |
| ST19 | 3 | 5 | – | 1 | 2 | **11** (at risk: evidence-heavy) |
| ST20 | 4 | 5 | – | – | 2 | **11** |
| ST21 | 4 | 5 | – | – | 2 | **11** |
| ST22 | 4 | 5 | – | – | 2 | **11** |
| ST23 | 3 | 5 | – | – | 2 | **10** (at risk: synthesis) |
| **Sum** | **73** | **102** | **14** | **14** | **46** | **249** |

Every subtopic has ≥ 8. Built and validated: the actual counts match this table exactly (249
questions; validate --run-code: 85 programs, 0 problems).

## Evidence items (lesson checks only)
L01-Q5 (Lab 0), L03-Q4 (Lab 1 optional part), L13-Q4 (Lab T), L14-Q3 and L14-Q4 (Lab E),
L17-Q4 (Lab 4 evidence). Optional asm step: L14-Q3 (b).
