# Rust for C/C++ Programmers — Source Index
Updated: 2026-12-11

**Scope:** the approved proposal `docs/proposals/rust-for-cpp.md`: 18 days × 75 min, 4 modules plus testing,
ecosystem and a capstone. The design brief is the user's outline `library/RustForC++Programmer/proposal.md`.
It isn't a source and isn't cited.
**Audience:** experienced C/C++ programmers. Skip programming basics and map every Rust concept to its
C/C++ counterpart.
**Toolchain:** rustc/cargo 1.100.1 stable, **edition 2024**, MSVC target (`x86_64-pc-windows-msvc`).
**Out of scope** (user decision, 2026-12-04): async Rust and `no_std`/embedded, mentioned at most as
pointers (see the end).

All sources were fetched or cloned on 2026-12-04. Git repositories were cloned to a scratch folder to read
the exact structure and licence: Comprehensive Rust, Microsoft RustTraining and the C++ to Rust Phrasebook.
Anything not confirmed is marked UNVERIFIED in its summary.

## Draft subtopics (day-topics, mapped to the proposal's day ranges)
| ID | Day-topic | Proposal module |
|---|---|---|
| D01 | Toolchain & Cargo vs CMake/vcpkg: `cargo new/build/run/check/test/fmt/clippy`, Cargo.toml/Cargo.lock, crates, editions, no headers | 1 (D1–3) |
| D02 | Basics rewired: `let`/`let mut` vs `const`, shadowing, exact-size integers, no promotion/implicit conversion, overflow, `as`, `const`≈`constexpr`, `static`, expressions/blocks, `if`/`loop`/`match` as expressions | 1 |
| D03 | Move by default (destructive) vs `std::move`; `Copy`/`Clone` vs copy ctor; `String`/`&str`/slices vs `std::string`/`string_view`/`char*`/`span`; `Vec`/arrays; **Lab 1** (port a small C tool) | 1 |
| D04 | Ownership & `Drop` vs destructors/RAII: drop order, rule of 3/5/0, no move ctors, leaks are safe | 2 (D4–8) |
| D05 | Borrowing: `&T`/`&mut T` (aliasing XOR mutation), NLL, iterator invalidation as a compile error, permissions model, borrow errors | 2 |
| D06 | Lifetimes: dangling references, annotations, elision rules, structs holding references, `'static`, temporaries (edition-2024 scopes) | 2 |
| D07 | Smart pointers & zero-cost layout: `Box`≈`unique_ptr`, `Rc`/`Arc`≈`shared_ptr`, `Weak`, `Deref`; `size_of`, NPO (`Option<&T>`), fat pointers, `repr(Rust)` | 2 |
| D08 | Interior mutability (`Cell`/`RefCell`/`OnceCell`), `Rc<RefCell<T>>`, cycles, graphs via arenas/indices, why no doubly linked list first; **Lab 2**; week-1 exam | 2 |
| D09 | Structs/`impl`/traits vs classes, virtual interfaces and C++20 concepts; derive; orphan rule; operator traits; `From`/`Into`/`TryFrom`; casts | 3 (D9–12) |
| D10 | Generics & monomorphization vs templates; bounds/`where` vs SFINAE/concepts; `impl Trait` vs `dyn Trait` (vtables, dyn compatibility); closures & `Fn*` vs lambdas/`std::function` | 3 |
| D11 | Enums as safe `std::variant`; patterns, `if let`/`let else`/let chains; `Option` vs `nullptr`; `Result` + `?` vs exceptions/errno; custom errors; panics | 3 |
| D12 | Iterators vs STL algorithms; modules & visibility vs headers/namespaces/`friend`; `macro_rules!` vs preprocessor; **Lab 3** (plugin parser / state machine) | 3 |
| D13 | Testing: unit/integration/doc tests, `#[should_panic]`, test organization, property tests (overview) | Testing (D13–14) |
| D14 | Ecosystem: crates.io, features, workspaces, profiles, Clippy/rustfmt, API guidelines, a short look at performance; week-2 exam | Ecosystem |
| D15 | Concurrency: `thread::spawn`/`scope`, `Send`/`Sync`, `Arc<Mutex<T>>`, `RwLock`, `Condvar`, channels, atomics & ordering (C++ memory model) | 4 (D15–17) |
| D16 | `unsafe`: the five capabilities, raw pointers, safe abstractions, UB, `static mut` (2024), `unsafe_op_in_unsafe_fn`, Miri | 4 |
| D17 | FFI: `repr(C)`, `unsafe extern "C"`, `#[unsafe(no_mangle)]`, `CString`/`CStr`, linking, unwinding (`C-unwind`), bindgen / cbindgen / cxx (overview); **Lab 4** | 4 |
| D18 | Capstone: port a C++ component (LRU cache or ring buffer) idiomatically; final exam | Capstone |

## Sources
| ID | Title | Type | Reliability | Licence | Subtopics |
|---|---|---|---|---|---|
| S001 | Comprehensive Rust: Fundamentals (Days 1–4) + course structure (Google) | docs | A | Apache-2.0 (code) + CC-BY-4.0 (docs) | D01–D13, D16 |
| S002 | Comprehensive Rust: deep dives (Concurrency AM, Unsafe, Chromium/Android C++ interop, Idiomatic Rust) | docs | A | Apache-2.0 + CC-BY-4.0 | D09, D10, D15–D18 |
| S003 | Microsoft, *Rust for C/C++ Programmers*, Parts I–II (ch. 1–16, case studies) | docs | B | MIT + CC-BY-4.0 | D01–D13, D15–D18 |
| S004 | Microsoft, *Rust for C/C++ Programmers*, Part III (ch. 17–19: best practices, C++ → Rust Semantic Deep Dives, macros) | docs | B | MIT + CC-BY-4.0 | D02, D09–D12, D14, D15, D18 |
| S005 | *The Rust Programming Language* (official Book; assumes Rust 1.98 + edition 2024) | book | A | MIT OR Apache-2.0 | D01–D17 |
| S006 | Brown University interactive edition of the Book (Cognitive Engineering Lab): permissions model, quizzes | book | A | repo MIT/Apache; quizzes/diagrams UNVERIFIED | D04–D06, D08 |
| S007 | *C++ to Rust Phrasebook* (Brown University Cognitive Engineering Lab) | book | B | MIT OR Apache-2.0 | D03, D04, D09–D14, D17, D18 |
| S008 | Rust By Example | docs | A | MIT OR Apache-2.0 | D02–D06, D09–D13, D15–D17 |
| S009 | Rust std docs: Option representation, cell, rc, sync::atomic, thread::scope, marker::Send | docs | A | MIT OR Apache-2.0 | D07, D08, D11, D15 |
| S010 | Rust Reference: type layout, operator overflow/casts, destructors, lifetime elision, UB, not-unsafe, dyn compatibility | docs | A | MIT OR Apache-2.0 | D02, D04, D06, D07, D10, D16, D17 |
| S011 | Rust Edition Guide: Rust 2024 (all chapters) | docs | A | MIT OR Apache-2.0 | D01, D06, D10, D11, D14–D17 |
| S012 | Rust release notes (RELEASES.md): feature stabilization versions | docs | A | MIT OR Apache-2.0 | version notes, all days |
| S013 | Rustlings (v6.5.0): exercise style | docs | A | MIT | exercise style; D13, D14 |
| S014 | rustc Error Code Index (E0382, E0499, E0502, E0505, E0597, E0716, E0106, E0373, E0277, E0004, E0133, …) | docs | A | MIT OR Apache-2.0 | D02–D06, D10, D11, D15, D16 |
| S015 | *Learning Rust With Entirely Too Many Linked Lists* (Aria Desires) | book | B | MIT | D07, D08, D16, D18 |
| S016 | The Rustonomicon | book | A | MIT OR Apache-2.0 | D03, D04, D07, D15–D17 |
| S017 | Mara Bos, *Rust Atomics and Locks* (O'Reilly 2023; ch. 1, 3 read) | book | A | © Mara Bos; web edition CC BY-NC-ND 4.0, **summarize only** | D08, D15 |
| S018 | OpenTitan, *Rust for Embedded C Programmers* | docs | B | Apache-2.0 (repo) | D02–D05, D09, D11, D12, D16, D17 |
| S019 | CXX guide (cxx.rs) + README (dtolnay) | docs | A | MIT OR Apache-2.0 | D17 |
| S020 | bindgen User Guide (intro, requirements, C++) | docs | A | BSD-3-Clause | D17 |
| S021 | The Cargo Book: profiles, features, workspaces, Cargo.toml vs Cargo.lock | docs | A | MIT OR Apache-2.0 | D01, D02, D14 |
| S022 | Clippy docs (lint groups) + Book Appendix D (dev tools) | docs | A | MIT OR Apache-2.0 | D01, D14 |
| S023 | Rust API Guidelines (checklist) | docs | A | MIT OR Apache-2.0 | D09, D11, D13, D14, D18 |
| S024 | Rust Design Patterns (rust-unofficial) | book | B | MPL-2.0 | D04, D08–D10, D12, D16–D18 |
| S025 | Miri README (UB detector) | docs | A | MIT OR Apache-2.0 | D13, D16 |
| S026 | rustc book: Command-line Arguments + Codegen Options (`--edition` default 2015, `--emit asm`, opt-level / debug-assertions / overflow-checks defaults) | docs | A | MIT OR Apache-2.0 | D01, D02, D07, D14 (RR-005) |
| S027 | Rust std docs: `std::collections` overview, `VecDeque`, `HashMap` (entry API, arbitrary order) | docs | A | MIT OR Apache-2.0 | D03, D08, D18 (RR-002) |
| S028 | cppreference: destructor destruction sequence, copy elision (C++17 guaranteed vs NRVO), std::move moved-from state | web | B | CC-BY-SA | D03, D04 (RR-001 a, d, e) |
| S029 | Rust std docs: `std::fmt` format parameters, `env::args`, `std::io`, `fs::File` | docs | A | MIT OR Apache-2.0 | D03 Lab 1, ST04 (RR-004) |

**Total: 29 sources** (A: 22, B: 7, C: 0). S028-S029 added 2026-12-11 (RR-001 a/d/e, RR-004). S026-S027 were added on 2026-12-04 by topic-study-programmer (step 0, RR-005 and RR-002's std docs).

### Licences of the two backbone courses (verified from the repos)
- **Comprehensive Rust** (github.com/google/comprehensive-rust, commit fe9f54e, 2026-12-03): **mixed
  Apache-2.0 / CC-BY-4.0.** Per the README's "License" section, *source code and code examples embedded in
  the docs* are Apache-2.0 (`LICENSE`). *Markdown files, documentation and images* are CC-BY-4.0
  (`LICENSE-CC-BY`), and the files carry matching SPDX headers. The user's belief "Apache 2.0" is only half
  right: **the prose and slides are CC-BY-4.0.** Both licences allow adaptation with attribution, and our
  lesson text stays our own.
- **Microsoft "Rust for C/C++ Programmers"** (github.com/microsoft/RustTraining, folder `c-cpp-book`,
  commit 26145f0, 2026-10-24; rendered at microsoft.github.io/RustTraining/c-cpp-book/; book title
  "Rust Bootstrap Course for C/C++ Programmers"): **dual-licensed MIT (`LICENSE`) and CC-BY-4.0
  (`LICENSE-DOCS`).** The README doesn't split code vs prose. Attribute Microsoft, and don't use Microsoft
  trademarks in a way that implies sponsorship. The "C++ → Rust Semantic Deep Dives" chapter is ch. 18,
  in **Part III "Best Practices & Reference"**, which matches the user's notes.

## Coverage matrix
| Subtopic | Sources | Examples? | Status |
|---|---|---|---|
| D01 Toolchain & Cargo | S001, S003 (ch2), S004 (headers→modules), S005 (ch1, 14), S011, S012, S021, S022, S013 | yes | ok |
| D02 Basics rewired | S001, S003 (ch3–4), S004 (const/static), S005 (ch3), S008, S010 (overflow, casts), S014, S018, S021 | yes | conflict (overflow wording, #1; `as` vs C cast, #9) |
| D03 Move, Copy/Clone, strings/slices | S001, S003 (ch7), S004 (containers), S005 (ch4), S007, S014 (E0382), S016, S018 | yes | ok |
| D04 Ownership & Drop | S001, S003, S005 (4.1, 15.3), S007, S008, S010, S016, S024 | yes | ok (drop-order nuance, #4) |
| D05 Borrowing | S001, S003, S005 (4.2), S006, S014, S018 | yes | ok |
| D06 Lifetimes | S001, S003 (7.1), S005 (10.3), S006, S010, S011, S014 | yes | ok (2021 vs 2024 temporaries, #11) |
| D07 Smart pointers & layout | S001, S003 (7.2), S004, S005 (ch15), S009, S010, S015 | yes | ok |
| D08 Interior mutability, cycles, arenas | S001, S003 (7.2, case study 2), S005 (15.5–15.6), S009, S015, S017, S024 | yes | ok |
| D09 Structs & traits vs classes | S001, S002 (Idiomatic), S003 (ch10), S004, S005 (ch5, 10, 18), S007, S018, S023, S024 | yes | ok |
| D10 Generics, dispatch, closures | S001, S002, S003 (ch10, 12), S004, S005 (ch10, 13, 18), S007, S010 (dyn compat), S012 | yes | conflict (concepts vs traits, #5) |
| D11 Enums, Option/Result, errors | S001, S003 (ch6, 9, case study 1), S004, S005 (ch6, 9), S007, S009, S011, S012, S018 | yes | ok |
| D12 Iterators, modules, macros | S001 (+ Macros day), S003 (ch8, 12), S004 (ch18–19), S005 (ch7, 13, 20.5), S007, S008 | yes | ok |
| D13 Testing | S001, S003 (8.1), S005 (ch11), S007, S008, S013, S025 | yes | ok |
| D14 Ecosystem, lints, performance | S005 (ch14, 13.4), S021, S022, S023, S003 (ch8), S007 (ecosystem), S011, S012 | partial | thin (performance/benchmarking, see Gaps) |
| D15 Concurrency | S002, S003 (ch13), S004 (volatile), S005 (ch16), S009, S011, S016, S017 | yes | conflict (if-let guard, #3) |
| D16 Unsafe | S001, S002, S005 (20.1), S010, S011, S015, S016, S024, S025 | yes | ok (Miri needs nightly, see Gaps) |
| D17 FFI & C++ interop | S002, S003 (ch14), S005 (20.1), S007, S009, S010, S011, S016, S018, S019, S020 | yes | conflict (edition-2024 syntax, #2) |
| D18 Capstone | S003 (ch16), S004 (idiom map), S007 (patterns), S015, S023, S024 | partial | thin (no source for the specific component, see Gaps) |

Every day-topic has at least 2 sources (minimum 6). The C++-framed sources are S001, S002, S003, S004, S007
and S018. Exercise or worked-example sources are S001, S003, S004, S013, S014, S015 and S017.

## Version and edition notes per feature (from S012, S011; for lessons, not for testing)
| Feature | Since | Day |
|---|---|---|
| `?` operator | 1.13 | D11 |
| `impl Trait` | 1.26 | D10 |
| Edition 2018 (NLL; NLL on 2015 since 1.36) | 1.31 | D05 |
| const generics (min) | 1.51 | D10 |
| Edition 2021 | 1.56 | D01 |
| `"{ident}"` format capture | 1.58 | D02 |
| `thread::scope` | 1.63 | D15 |
| `let`–`else`; GATs | 1.65 | D11; D10 |
| crossbeam-channel inside `std::sync::mpsc` | 1.67 | D15 |
| `OnceCell`/`OnceLock` | 1.70 | D08/D15 |
| `mpsc::Sender: Sync` | 1.72 | D15 |
| Cargo `[lints]`; `[workspace.lints]` | 1.74 | D14 |
| `async fn` / RPIT in traits (async itself out of scope) | 1.75 | D10 (mention) |
| `c"..."` literals | 1.77 | D17 |
| `LazyLock`/`LazyCell` | 1.80 | D08/D15 |
| `#[expect]` | 1.81 | D14 |
| `&raw const/mut`, `unsafe extern` blocks, unsafe attributes, `use<..>` | 1.82 | D16/D17/D10 |
| **Edition 2024** | **1.85** (2025-02-20) | all |
| Trait upcasting | 1.86 | D10 |
| let chains (2024 only) | 1.88 | D11 |
| Book baseline | 1.98 + 2024 | – |
| Never-type fallback no longer edition-specific | 1.100 | – |
| Course PC | 1.100.1 | D01 |

**Edition-2024 changes the lessons must respect (S011):**
- `unsafe extern` blocks and `#[unsafe(no_mangle)]` / `export_name` / `link_section`;
- `unsafe_op_in_unsafe_fn` warns;
- references to `static mut` are denied;
- `if let` and tail-expression temporaries drop earlier;
- let chains, RPIT captures all lifetimes, match-ergonomics reservations;
- `env::set_var` is unsafe;
- `Box<[T]>::into_iter` yields values;
- resolver 3.

The Study App runner proposed `--edition 2021` in the proposal. Since the user chose edition 2024, Run-button
samples must compile with **`--edition 2024`**.

## Conflicts (teach the official statement; name the source)
1. **Integer overflow.** S001 says overflow is "defined": it panics in debug and wraps in release. S018
   calls it "implementation-defined", must crash or wrap. S010 (Reference) is precise: with debug assertions
   it *must* panic; other builds may panic or wrap; it's never UB, and wrapping is two's complement.
   `MIN / -1` is checked even with checks off. S021: `overflow-checks` is on in `dev`, off in `release`, and
   configurable. **Teach S010 + S021.** The contrast with C/C++ signed-overflow UB is consistent across sources.
2. **FFI syntax (edition).** S003 ch. 14 uses `#[no_mangle]` and plain `extern "C"` (with 2021 playground
   links), S008 uses `extern { }` and S018 uses `extern "C" {}` + `#[no_mangle]`. In **edition 2024** these
   are errors. S011, S005 (ch. 20.1), S016 and S002 use `unsafe extern "C" { }` and `#[unsafe(no_mangle)]`
   (available in all editions since 1.82). **Teach the 2024 syntax** and show the old form only as "what you'll
   see in older code".
3. **Lock guard in `if let`.** S017 (2023, edition-2021 semantics) says a guard in an `if let`/`match`
   scrutinee lives to the end of the whole statement. In **edition 2024**, `if let` scrutinee temporaries drop
   *before the `else` branch* but still live through the `then` block, and `match` is unchanged (S011).
   The advice "bind the guard with a separate `let`" stays correct. The RwLock example deadlocks in 2021 but
   not in 2024.
4. **Drop order.** S007 says variables drop in reverse declaration order "like C++", which S010 confirms for
   variables. But S010 says struct **fields** drop in **declaration** order, while C++ destroys members in
   reverse declaration order (C++ side not fetched here, UNVERIFIED, RR-001). This is a nuance worth a
   "predict the output" question once the C++ side is confirmed.
5. **Traits vs C++20 concepts.** S004's table: "nearly identical intent". S001: Rust type-checks generic
   bodies against their bounds at definition, while C++ templates (even constrained ones) are checked on
   instantiation (C++ side UNVERIFIED, RR-001). Teach "similar purpose, different checking model".
6. **Miri and FFI.** S003 says Miri "cannot cross FFI boundary (skips C calls)". S025 (Miri README) says it
   has no access to most FFI and stops with an "unsupported operation: can't call foreign function" error.
   **Teach S025.** S003's speed figures (~100×, etc.) are unsourced; don't test them.
7. **Book chapter numbers.** S001 links "Chapter 19.1" for unsafe. The current Book (S005) has it at
   **20.1**, after the async chapter was inserted. Cite the current numbers.
8. **Brown interactive Book attribution.** The user's outline says "Stanford Secure Computer Systems
   Group". The site, lab page and repo (S006) all say **Brown University, Cognitive Engineering Lab**
   (Crichton, Krishnamurthi et al.). Use Brown.
9. **`as` casts.** S018 says `as` "behaves exactly the same way as in C". S010: float→int `as` *saturates*
   (NaN→0) rather than being UB, so it isn't quite C. S004 also warns that `as` can truncate. Teach S010.
10. **Exception-safety mapping.** S004 maps C++ "no-throw" to "returns `Result`". Returning `Result`
    doesn't rule out panics. Present it as an analogy, not an equivalence.
11. **Tail-expression temporaries.** Older (2021) material may show E0597 for `c.borrow().len()` as a
    block's tail expression. In 2024 it compiles (S011). Make sure "Does this compile?" items state edition 2024.

## Gaps
- **C++-side facts used in comparisons aren't sourced in this collection.** Examples: member destruction
  order, concept checking, `shared_ptr` refcount atomicity, C++17 guaranteed copy elision, and the
  moved-from state. Most C++ facts come *through* the Rust-side sources (S001, S003, S004, S007). Anything
  stated directly about C++ needs a cppreference/standard citation (RR-001). The sibling collections
  `cpp-for-c-programmers` and `cpp-concurrency` may already hold suitable sources.
- **D18 capstone component.** No source walks through an LRU cache or ring buffer in Rust. The std docs for
  `VecDeque` and `HashMap` (and arena/index patterns) weren't summarized (RR-002). The capstone must be
  designed by the analyst and verified with `validate --run-code`.
- **D14 performance.** Only the zero-cost principle (S005 13.4), the profiles (S021) and S004 ch. 17 hints.
  There's no source on benchmarking (`cargo bench` / criterion) or on inspecting assembly (`cargo asm`,
  Compiler Explorer) for the outline's "show the assembly" tip (RR-003).
- **Lab 1 (port a C tool) I/O APIs.** `std::env::args`, `std::io::Read`/`BufRead`, `File`, hex formatting.
  They're covered only by the S005 ch. 12 I/O project and the S008 std_misc headings, not summarized in detail (RR-004).
- **Miri needs nightly**, and Windows targets are less well supported (S025). A Miri lab is optional evidence
  only, or it must use the `--target x86_64-unknown-linux-gnu` cross-interpretation the README suggests.
- **Crate-based material can't run in the Study App** (single-file `rustc`): `thiserror`/`anyhow` (S001),
  `proptest`/`insta` (S003), cxx/bindgen (S019, S020), and S002's link checker. These are evidence labs or concept questions.
- **Licence of Brown's quizzes/diagrams** (S006) is unclear. Don't copy quiz items; redraw diagrams in our own form.
- **S017** is no-derivatives (CC BY-NC-ND): summarize only.
- Not read in detail: Comprehensive Rust Macros day, Android interop pages, and the MS ch. 15 embedded
  chapter (out of scope); Rust Atomics and Locks ch. 2, 4–10; Rustonomicon "Implementing Vec/Arc".
- Small UNVERIFIED items:
  - Clippy configuration details (S022);
  - whether recent bindgen emits `unsafe extern` (S020);
  - S004's "float in `const fn` since 1.82";
  - whether `cargo new` defaults to edition 2024 on 1.100 (S011);
  - OpenTitan's original author (S018).

## Out-of-scope pointers (verified to exist; not summarized, per the user's decision)
- **Async:**
  - Comprehensive Rust Concurrency afternoon (S002);
  - the Book ch. 17 (S005);
  - Microsoft "Async Rust" book (microsoft.github.io/RustTraining/async-book/).
- **no_std / embedded:**
  - *The Embedded Rust Book*, https://docs.rust-embedded.org/book/ (repo rust-embedded/book: LICENSE-MIT, LICENSE-APACHE, LICENSE-CC-BY-SA);
  - Comprehensive Rust Bare-Metal day;
  - Microsoft ch. 15;
  - S018 (most of it general, some parts embedded).

## Dropped / not used
- **"Comprehensive Rust 2-Day Fork"** (user's notes): not searched for. It isn't needed because S001's
  structure is used directly. Not verified.
- **simplifycpp.org** (cited in the user's outline): a blog, not needed. The claims it was cited for
  (`Rc<RefCell<T>>`, `Arc<Mutex<T>>` for graphs) are covered by S005, S009 and S015.
- **cbindgen, autocxx**: only described via S019's comparison page. No own source.
- No source was dropped for failing verification. Every listed source loaded. One redirect was followed:
  marabos.nl/atomics → mara.nl/atomics.
- **Added beyond the user's list:**
  - S007, C++ to Rust Phrasebook (Brown): the most C++-specific mapping source found;
  - S012, release notes (version facts);
  - S014, error-code index (compile-error questions);
  - S024, Rust Design Patterns (capstone idioms);
  - S025, Miri (unsafe checking).

## Analyst decisions (topic-analyst, 2026-12-04)
The plan uses subtopic IDs `ST01`-`ST23` (`plan/subtopics.json`). The draft IDs D01-D18 above are kept for history. Lesson L## = day ##.
Two merges keep the final within 45 min: draft D02's expressions/control flow join ST02, and D10's closures join D12's iterators (ST16, as in Book ch. 13 and MS ch. 12). Labs are not subtopics; they sit inside lessons (see `labs` in `subtopics.json`).

### Subtopic map (D -> ST)
| Day / lesson | Draft | Subtopics | Lab / exam |
|---|---|---|---|
| 1 / L01 | D01, D02 | ST01 Toolchain & Cargo; ST02 Syntax habits rewired (part 1) | Lab 0 (Cargo evidence) |
| 2 / L02 | D02, D03 | ST02 (part 2: expressions); ST03 Move, Copy/Clone | |
| 3 / L03 | D03 | ST04 Strings, slices, arrays, Vec | Lab 1 (port a C word counter / hex dump) |
| 4 / L04 | D04 | ST05 Ownership & Drop | |
| 5 / L05 | D05 | ST06 Borrowing | |
| 6 / L06 | D06 | ST07 Lifetimes & temporaries | Lab 2 (C++ bug zoo -> compiler errors) |
| 7 / L07 | D07 | ST08 Smart pointers; ST09 Zero-cost layout | |
| 8 / L08 | D08 | ST10 Interior mutability; ST11 Cyclic data, arenas | **W1** (ST01-ST11) |
| 9 / L09 | D09 | ST12 Structs, impl, traits vs classes, conversions | |
| 10 / L10 | D10 | ST13 Generics & dispatch | |
| 11 / L11 | D11 | ST14 Enums, patterns, Option; ST15 Error handling | |
| 12 / L12 | D10 (closures), D12 (iterators) | ST16 Closures & iterators | Lab 3 (state machine / plugin interpreter) |
| 13 / L13 | D12 (modules, macros), D13 | ST17 Modules, visibility, cfg & macros; ST18 Testing | Lab T (cargo test evidence) |
| 14 / L14 | D14 | ST19 Ecosystem & performance | Lab E (profiles/Clippy evidence); **W2** |
| 15 / L15 | D15 | ST20 Concurrency | |
| 16 / L16 | D16 | ST21 Unsafe | |
| 17 / L17 | D17 | ST22 FFI & interop | Lab 4 (CRT + qsort callback in Run; cl.exe/build.rs/staticlib evidence) |
| 18 / L18 | D18 | ST23 Capstone (ring buffer port) | **Final** |

### Coverage matrix (ST)
"C++ side" sources live in sibling collections and are cited by path in a separate bracket (`[C++: cpp-for-c-programmers/S008]`), never inside an `[S###]` group (the Study App would link the wrong local source).

| Subtopic | W | Sources (this collection) | C++ side (by path) | Examples? | Assessed as | Status |
|---|---|---|---|---|---|---|
| ST01 Toolchain & Cargo | 2 | S001, S003, S005, S021, S022, S011, S012, S013 | cpp-for-c-programmers/S013 (headers, ODR) | yes | evidence (Lab 0) + concept | ok |
| ST02 Syntax habits rewired | 2 | S001, S003, S004, S005, S008, S010, S014, S018, S021, S012, S026 | cpp-for-c-programmers/S031 (casts) | yes | runnable | ok (conflicts 1, 9 resolved) |
| ST03 Move, Copy/Clone | 3 | S001, S003, S005, S007, S014, S016, S018 | cpp-for-c-programmers/S006, S017 | yes | runnable + compile items | ok; moved-from C++ state prose-only (RR-001) |
| ST04 Strings, slices, Vec | 2 | S001, S003, S004, S005, S007, S018 | cpp-for-c-programmers/S008 | yes | runnable (+ Lab 1) | ok (RR-004 non-blocking) |
| ST05 Ownership & Drop | 3 | S001, S003, S005, S007, S008, S010, S016, S024 | cpp-for-c-programmers/S006 | yes | runnable (predict output) | ok (conflict 4 resolved) |
| ST06 Borrowing | 3 | S001, S003, S005, S006, S014, S018 | cpp-for-c-programmers/S008 (invalidation table), S011 | yes | compile items + runnable | ok |
| ST07 Lifetimes & temporaries | 3 | S001, S003, S005, S006, S010, S011, S014 | cpp-for-c-programmers/S011 | yes | compile items + runnable (+ Lab 2) | ok (conflicts 3, 11 resolved) |
| ST08 Smart pointers | 3 | S001, S003, S005, S009, S015, S016 | cpp-for-c-programmers/S007 (shared_ptr atomic count) | yes | runnable | ok |
| ST09 Zero-cost layout | 2 | S001, S009, S010, S016, S018, S005, S026 | - | yes | runnable (guaranteed comparisons) + optional asm evidence | ok (RR-003 decided) |
| ST10 Interior mutability | 2 | S001, S003, S005, S009, S017, S004 | cpp-for-c-programmers/S031 (const_cast) | yes | runnable | ok |
| ST11 Cyclic data, arenas | 2 | S003, S004, S005, S009, S015, S024 | cpp-for-c-programmers/S007 | yes | runnable | ok |
| ST12 Structs, traits vs classes | 3 | S001, S002, S003, S004, S005, S007, S018, S023, S024 | cpp-for-c-programmers/S031, S009 | yes | runnable | ok |
| ST13 Generics & dispatch | 3 | S001, S002, S003, S004, S005, S007, S010, S012 | cpp-for-c-programmers/S010 (concepts), S023 (templates) | yes | runnable + compile items | ok (conflict 5 resolved) |
| ST14 Enums, patterns, Option | 3 | S001, S003, S005, S007, S009, S011, S012, S018 | cpp-for-c-programmers/S027 (optional, variant) | yes | runnable | ok |
| ST15 Error handling | 3 | S001, S003, S004, S005, S007, S009, S012 | cpp-for-c-programmers/S014 (expected), S005 (exceptions) | yes | runnable | ok (conflict 10 resolved) |
| ST16 Closures & iterators | 2 | S001, S003, S004, S005, S007, S008 | cpp-for-c-programmers/S009 (lambdas) | yes | runnable (+ Lab 3) | ok |
| ST17 Modules, cfg, macros | 2 | S001, S003, S004, S005, S007, S008 | cpp-for-c-programmers/S013, S016 | yes | runnable (inline mods) + concept | ok |
| ST18 Testing | 2 | S001, S003, S005, S007, S008, S013, S023 | - | yes | evidence (Lab T) + concept | ok (Run button can't run #[test]) |
| ST19 Ecosystem & performance | 2 | S005, S021, S022, S023, S003, S007, S011, S012, S026 | - | partial | evidence (Lab E) + concept | **thin: benchmarking concept-only** (RR-003 decided; RR-005 done: S026) |
| ST20 Concurrency | 3 | S002, S003, S004, S005, S009, S011, S016, S017 | cpp-concurrency/S006, S011; cpp-for-c-programmers/S007 | yes | runnable (deterministic) | ok (conflict 3 resolved) |
| ST21 Unsafe | 3 | S001, S002, S005, S010, S011, S015, S016, S024, S025 | cpp-for-c-programmers/S011 | yes | runnable (sound code) + concept (Miri) | ok (conflicts 6, 7 resolved) |
| ST22 FFI & interop | 2 | S002, S003, S005, S007, S009, S010, S011, S016, S018, S019, S020 | cpp-for-c-programmers/S012 (language linkage) | yes | runnable (Lab 4 core) + evidence + concept (cxx/bindgen) | ok (conflict 2 resolved) |
| ST23 Capstone | 2 | S003, S004, S007, S015, S023, S024, S027 | - | partial | runnable | **flagged: synthesis** (RR-002 std docs done: S027) |

Every subtopic has at least 6 sources of reliability A or B. No subtopic is blocked.

### Conflict resolutions (binding for lesson and exam writers)
Rule: teach the official statement (Reference, std docs, Edition Guide), name the source, and teach edition-2024 rules. A disputed claim may appear only as a wrong option. Never test a disputed fact or an observed-only number.

1. **Integer overflow.** Teach S010 + S021: with debug assertions / `overflow-checks` on (Cargo `dev`, and the Run button) overflow **must panic**; with them off (Cargo `release` default) it wraps in two's complement; it is **never UB**; `MIN / -1` is always checked; constant overflow is a compile error (deny lint `arithmetic_overflow`). Probe: the Run button panics with "attempt to add with overflow" (exit 101); `-C opt-level=3` alone wraps. S001's "defined" and S018's "implementation-defined" are not tested as wording. Test "never UB" and "panics in debug/Run".
2. **FFI syntax.** Teach `unsafe extern "C" { ... }` (with `safe fn` items) and `#[unsafe(no_mangle)]` [S011, S005, S016, S002]. Probe: the old forms fail in 2024 with "extern blocks must be unsafe" and "unsafe attribute used without unsafe" (no E-codes) and compile in 2021. S003 ch. 14 / S008 / S018 FFI code is never copied; the old form is shown only as "older code".
3. **Lock guard in `if let`.** Teach the 2024 rule [S011]: `if let` scrutinee temporaries drop before `else` and live through the `then` block; `match` keeps them to the end of the statement. Probe: a Drop-printing scrutinee prints "drop" before "else" in 2024 and after it in 2021; the RwLock read-then-write-in-`else` program works in 2024; the `match` version deadlocks (Run timeout 5 s). The advice "bind the guard with a separate `let`" [S017] stays the taught habit. Deadlock programs are Try-it/prediction only.
4. **Drop order.** Teach S010: variables drop in reverse declaration order, struct fields in declaration order; overwriting drops the old value at once; moved-out values are not dropped. Probe-verified output. The C++ contrast (members destroyed in reverse) is backed only partly by cpp-for-c-programmers/S006: prose only, not tested, until RR-001 (a) is answered. Graded items test the Rust order.
5. **Traits vs C++20 concepts.** Teach "similar purpose, different checking model": Rust checks a generic body against its bounds at definition [S001] (probe: `a + b` on unbounded `T` = E0369 even when only called with integers); concepts give call-site diagnostics [C++: cpp-for-c-programmers/S010] and templates generate code only at instantiation [C++: cpp-for-c-programmers/S023]. S004's "nearly identical intent" is only a distractor.
6. **Miri and FFI.** Teach S025: Miri stops with "unsupported operation: can't call foreign function"; it does not "skip" C calls. S003's speed figures are never tested. Miri is concept-only (probe: `cargo miri` -> "component not available for the stable toolchain").
7. **Book chapter numbers.** Cite the current Book: Unsafe Rust = ch. 20.1 [S005].
8. **Brown interactive Book.** Attribute to Brown University's Cognitive Engineering Lab [S006], never "Stanford".
9. **`as` casts.** Teach S010: int-to-int truncates/extends, float-to-int saturates (NaN -> 0). Probe: `300i32 as u8` = 44, `-1i32 as u32` = 4294967295, `3.9 as i32` = 3, `NaN as i32` = 0, `1e20 as i32` = i32::MAX. "Exactly like a C cast" (S018) is a distractor; prefer `TryFrom` [S004].
10. **Exception-safety mapping.** `Result` vs no-throw is an analogy, not an equivalence [S004]: a `Result`-returning function can still panic. No item may claim otherwise.
11. **Tail-expression temporaries.** Every "Does this compile?" item says "edition 2024". Probe: `c.borrow().len()` as a tail expression is E0597 in 2021 and compiles in 2024.

New points found by the probes (same rule):

12. **Panic output.** Panic messages carry a per-run thread id (`thread 'main' (8316) panicked at main.rs:5:22`). Never grade stderr or a panicking program's output; `expected` is stdout only.
13. **Layout numbers.** Guaranteed (gradable as comparisons): `Option<&T>` = `&T`, `Option<Box<T>>` = `Box<T>`, `Option<NonZeroU32>` = `u32`, `Option<fn()>` = `fn()`, `()`/empty struct = 0, `repr(C)` layouts (AC = 12). Observed only (notes): `Option<u32>` = 8, repr(Rust) `{u8,u32,u8}` = 8 (reordered), `&[T]`/`&str`/`&dyn` = 16, `String`/`Vec` = 24, `Rc` = 8, empty `repr(C)` struct = 0.
14. **Codes without E-numbers.** 2024 unsafe extern/attribute errors, match-ergonomics reservations, `static_mut_refs` (deny lint, part of `rust_2024_compatibility`) and `arithmetic_overflow`. Ask for the rule or lint, not a code.
15. **Verify codes, don't recall them.** A mutable closure capture followed by a read gave **E0502**, not E0499; `Copy` + `Drop` gives **E0184**. Every code in an answer key comes from `validate --run-code` output or this probe list.
16. **FFI in the Run button works.** Single-file `rustc` on MSVC links the CRT: `abs`, `strlen` (with `c"hello"`), `labs` declared as `safe fn`, and `qsort` with a Rust `extern "C"` comparator all ran; `#[unsafe(no_mangle)] pub extern "C" fn` compiles. So Lab 4's "call C, and C calls back into Rust" core is auto-gradable; only linking your own C library needs the Cargo evidence part.
17. **No Rust day in cpp-concurrency.** The proposal says `cpp-concurrency` has a parallel day 15 on Rust concurrency; its current plan has none. ST20 links to that course's memory-order lessons by name only and cites its sources by path for the C++ side. No cross-course dependency.

### Probe results (2026-12-04, Study App runner: `rustc --edition 2024 -C debuginfo=0 -C opt-level=0`, rustc 1.100.1 MSVC)
| Probe | Result |
|---|---|
| `size_of` set (see 13) | as listed in 13 |
| Overflow in Run | panic "attempt to add with overflow", exit 101; `255u8 + 1` constant = compile error (`arithmetic_overflow`) |
| `wrapping_add`/`checked_add`/`saturating_add`/`overflowing_add` on 255u8 | 0 / None / 255 / (0, true) |
| let chains + let-else | OK (2024) |
| `unsafe extern "C"`, `safe fn`, `#[unsafe(no_mangle)]`, `c"..."`, qsort callback | OK, output `abs=5 strlen=5 labs=7`, `[1, 3, 5, 9] 42` |
| Old FFI syntax | 2024: 2 errors (no codes); 2021: compiles |
| if-let scrutinee drop | 2024: drop before `else`; 2021: after; `match`: at end of statement |
| RwLock if-let write in `else` / same with `match` | OK / deadlock (timeout 5 s) |
| Tail-expression `RefCell` borrow | 2024 OK; 2021 E0597 |
| `&STATIC_MUT` / `&raw const STATIC_MUT` | deny `static_mut_refs` / OK |
| `env::set_var` without `unsafe` | E0133 |
| Deref inside `unsafe fn` without block | warning E0133 (`unsafe_op_in_unsafe_fn`) |
| Drop order | `c old` (on overwrite), `moved`, `end of main`, `c new`, `var b`, `field first`, `field second`, `var a` |
| RefCell double `borrow_mut` / `unwrap` on None / index OOB | panics "RefCell already borrowed" / "called `Option::unwrap()` on a `None` value" / "index out of bounds: the len is 3 but the index is 3" |
| Threads (Arc<Mutex>, scope, mpsc sorted, atomics) | deterministic: 8000, [10, 20, 30, 40], [0, 1, 4], 2000 |
| LazyLock, OnceCell, trait upcasting, `use<'a>`, `Box<[T]>::into_iter` by value | all OK |
| Match ergonomics `if let Some(mut x) = &Some(5)` | error (no code) "cannot mutably bind by value within an implicitly-borrowing pattern" |
| Error codes verified | E0382 (also loop move, FnOnce twice), E0384, E0596, E0499, E0502 (push while borrowed, push in `for`, closure capture), E0505, E0506, E0507, E0597, E0716, E0106 (fn and struct field), E0515, E0373, E0277 (Rc not Send, RefCell not Sync, `?` in `()` main, i32 + i64 with E0308), E0004, E0133, E0308, E0072, E0599, E0038, E0117, E0369, E0184, E0040; `unsafe impl Send` for a raw-pointer wrapper compiles |
| NLL | borrow used before `push` then `push`: OK |
| Cargo | `cargo new` writes `edition = "2024"`; `cargo clippy`, `cargo test` work |
| `rustc --emit asm -C opt-level=2` | `Option<&u64>` match = `testq %rcx,%rcx; je; movq (%rcx),%rax` (a null test, no tag) |
| `#![feature(test)]` (for `#[bench]`) | E0554 on stable |
| Miri | not installed (`cargo miri` -> component not available for stable) |

### Gap decisions
- **RR-001 (C++-side facts):** mostly answered from sibling collections by path: shared_ptr atomic counts (cpp-for-c-programmers/S007), concepts and template instantiation (S010, S023), iterator invalidation (S008), RAII/rule of 3/5/0 (S006), casts (S031), language linkage (S012), optional/variant (S027), expected (S014), C++ memory model (cpp-concurrency/S006, S011). (a) member destruction order, (d) C++17 guaranteed copy elision and (e) moved-from state of std types: answered by S028 (2026-12-11); the plan still treats them as prose-only.
- **RR-002 (capstone):** synthesis accepted. Component chosen: **fixed-capacity ring buffer** (std-only, auto-gradable), with an optional LRU stretch (HashMap + index arena). Code is original and must pass `validate --run-code`. VecDeque/HashMap std docs still requested, **non-blocking** (needed for one "in production use VecDeque" note and the stretch).
- **RR-003 (assembly/benchmarking):** decided: zero overhead is shown with `size_of` comparisons in the Run button (guaranteed facts, S009/S010) plus an optional `--emit asm` evidence step and the probe listing above; no Compiler Explorer. Benchmarking is concept-only (`#[bench]` is nightly, criterion is a crate); timings are never graded. Citation for rustc's `--emit`/codegen options requested as RR-005 (non-blocking).
- **RR-004 (Lab 1 I/O):** non-blocking. Lab 1's graded core embeds its input (`const INPUT`), so it needs only slices, iterators and `{:08x}`/`{:02x}` formatting; `env::args`/`File` appear only in the optional evidence part (S005 ch. 12, S008 are enough meanwhile).
- **Miri:** concept-only. Installing nightly (`rustup toolchain install nightly --component miri`) for an optional evidence step is a question for the user later; the plan doesn't depend on it.
- **Lab 4 evidence** needs `cl.exe`/`lib.exe` from an x64 Native Tools prompt (VS is installed for the C++ courses); cxx and bindgen stay concept-only (crates; bindgen needs LLVM).
- **Evidence-lab conventions** (as in claude-code-advanced): labs run in a throwaway folder outside the repo (`%USERPROFILE%\rust-labs\lab-<n>`), deleted afterwards; the student pastes commands + output excerpts + a 2-4 sentence interpretation; rubric 1 / 0.5 / 0 (all items present, genuine and explained / incomplete or unexplained / missing, inconsistent or fabricated). Evidence items appear only in lesson check questions, never in W1/W2/final.
- **Pacing:** 18 new-material days, no review/buffer days (user-approved). W1 day 8, W2 day 14, final day 18. Day 18 = capstone ~30 + final ~45 (46 items), no repetition block; see `pacing_notes`.

### Step-0 research (topic-study-programmer, 2026-12-04)
- **RR-005 done -> S026** (rustc book). Backs: the Run button's `rustc -C opt-level=0` has debug assertions and therefore overflow checks on by default; `-O` turns both off; `--emit asm` writes the assembly; `--edition` defaults to 2015 (hence the Run button's explicit `--edition 2024`).
- **RR-002 std docs done -> S027** (collections overview, VecDeque, HashMap). Backs: "in production use `VecDeque`" (a growable ring buffer that grows rather than overwrites), HashMap's arbitrary iteration order and entry API for the LRU stretch, and the official "linked list only if you are absolutely certain" advice.
- RR-001 (three prose-only C++ facts) and RR-004 left as they are (non-blocking).

### Step-0 follow-up (topic-researcher, 2026-12-11)
- **RR-001 done -> S028** (C++ member destruction order reverse of declaration, guaranteed elision vs NRVO, valid-but-unspecified). Confirmed: C++ destroys members in reverse, Rust fields drop in declaration order (conflict 4 now has both sides). Rated B (cppreference, read through a summarizing fetch): graded items should be Rust-side; C++ claims stay prose or are verified by an MSVC test first. Probe 2026-12-11 (MSVC): members `a, b, c` are destroyed in the order c, b, a.
- **RR-004 done -> S029** (std::fmt, env::args, io, fs::File). stdout flushing / `read_line` newline / `Ok(0)` at EOF are UNVERIFIED on the fetched pages. Probe 2026-12-11 (rustc, stdin `hi\n`): `read_line` returned 3 with `"hi\n"`, then 0 with `""` at EOF; flushing not probed.
- Library books (Tour of C++, C++ Concurrency in Action) had no relevant hits for these topics.
