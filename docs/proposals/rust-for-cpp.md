# Proposal: "Rust for C/C++ Programmers" course

Status: **proposal only, nothing built.** Date: 2026-12-04. Proposed slug: `rust-for-cpp`.

## 1. What the folder holds
`library/RustForC++Programmer/` contains only `proposal.md`: the user's own outline, not a book. It gives:
- **Paradigm shifts** (C/C++ → Rust): ownership instead of manual memory or convention-based RAII; destructive move by default and immutable by default; `&T` / `&mut T` aliasing-XOR-mutation; traits instead of inheritance; `Result`/`Option` instead of errno, NULL and exceptions; Cargo instead of CMake and headers.
- **Mental adjustments:** fight the borrow checker early; cyclic structures need `Rc<RefCell<T>>`, `Weak` or arenas; enums are tagged unions; `unsafe` is a scalpel.
- **4 modules:**
  1. syntax and Cargo;
  2. ownership, borrowing and smart pointers;
  3. data modeling, polymorphism and errors;
  4. concurrency, `unsafe` and FFI.

  Each module has a hands-on lab.
- **Guidelines:**
  - skip programming basics;
  - map every concept to its C/C++ counterpart;
  - show the zero overhead (`Option<&T>` is the size of a pointer, `Box<T>` is one pointer);
  - never start with a doubly linked list.
- **Sources:** mainly **Google's Comprehensive Rust** (Apache 2.0) and **Microsoft's Rust for C/C++ training**, plus Rustlings, the Rust Book (Brown interactive edition), Rust By Example, *Too Many Linked Lists*, the Rustonomicon, Mara Bos's *Rust Atomics and Locks*, the Embedded Rust Book, OpenTitan's "Rust for C devs", and cxx.rs.

The course follows that outline. I only add pacing, question types, the toolchain and the pipeline.

## 2. Sources (the researcher verifies each one, with its license)
| Source | Role | License / note |
|---|---|---|
| **Comprehensive Rust** (google.github.io/comprehensive-rust, GitHub repo) | Backbone: structure, examples, exercises (Fundamentals plus the Concurrency, Unsafe and Chromium/C++-interop modules) | Apache 2.0: may be adapted **with attribution**. Our text is still our own. |
| **Microsoft Rust training for C/C++ programmers** | Side-by-side C++ → Rust comparisons, translation case studies | **To verify:** the exact repo/URL and its license |
| **The Rust Programming Language** (official book) and the **Brown interactive edition** (rust-book.cs.brown.edu) | Main explanations; the ownership/permission diagrams and the quiz style | MIT/Apache (official). Brown edition: verify, cite only. |
| **Rust By Example**, **std docs**, **Rust Reference** | Syntax and API facts | MIT/Apache |
| **Rustlings** | The "fix the compile error" exercise style | MIT; our own exercises in that style |
| **Learning Rust With Entirely Too Many Linked Lists** | Why pointer-heavy structures clash with ownership | Cite and summarize |
| **The Rustonomicon** | `unsafe`, raw pointers, layout, `repr(C)`, FFI rules | MIT/Apache |
| **Rust Atomics and Locks** (Mara Bos, free to read online) | Memory ordering and building primitives | Copyrighted (O'Reilly): summarize only |
| **OpenTitan "Rust for C devs"**, **cxx.rs**, **bindgen guide** | C and C++ interop | Open docs |
| **Embedded Rust Book** | `no_std` overview (optional) | MIT/Apache |

## 3. Proposed course: 18 days × 75 min, about 220 questions, about 70 runnable programs
| Days | Module (from the outline) | Content |
|---|---|---|
| 1–3 | **1. Compile in 10 minutes** | `cargo new`/`build`/`test`/`fmt`/`clippy` vs. CMake/vcpkg; `let`/`let mut` vs. `const`; move by default (destructive) vs. `std::move`; `Copy`/`Clone`; expressions, `match`, loops as expressions; slices and `String`/`&str` vs. `char*`/`std::string`. **Lab 1:** port a small C tool (word counter or hex dump). |
| 4–8 | **2. Ownership and borrowing** | `Drop` vs. destructors; aliasing XOR mutation (`&T`≈`const T&`, `&mut T`≈`T&`) and why it prevents iterator invalidation; lifetimes and elision; `Box`≈`unique_ptr`, `Rc`/`Arc`≈`shared_ptr`, `Weak`; `Cell`/`RefCell` interior mutability; graphs via indices/arenas; zero-cost layout (`Option<&T>`, `Box`). **Lab 2:** trigger the classic C++ bugs (dangling reference, iterator invalidation, use-after-move) and read the errors. **Week 1 exam.** |
| 9–12 | **3. Data modeling, polymorphism, errors** | Structs, `impl`, traits vs. classes and C++20 concepts; generics and monomorphization vs. templates; `impl Trait` vs. `dyn Trait` (vtables); enums as safe `std::variant`; `Option`/`Result`, `?`, custom errors; iterators and closures vs. STL algorithms and lambdas; modules and visibility; macros (`macro_rules!` overview). **Lab 3:** a plugin-style parser or state machine. |
| 13–14 | **Testing and the ecosystem** | Unit and integration tests, doc tests, crates.io, features, workspaces, `clippy` lints, a short look at performance. **Week 2 exam.** |
| 15–17 | **4. Concurrency, `unsafe`, interop** | `Send`/`Sync`, `thread::spawn`/`scope`, `Arc<Mutex<T>>`, channels, atomics and ordering (tied to the C++ memory model); what `unsafe` unlocks and how to wrap it in safe APIs; `#[repr(C)]`, `extern "C"`, calling C from Rust and back, bindgen and cxx (overview). **Lab 4:** call a C function from Rust and back. |
| 18 | **Capstone and final** | Port a small C++ component (e.g. an LRU cache or a ring buffer) to idiomatic Rust, plus the **final exam**. |

**Question types:**
- concept and multiple-choice questions;
- **"Does this compile? If not, why?"** — the borrow-checker questions, the core of the course;
- predict the output;
- C++ → Rust mapping;
- **auto-graded Rust code questions:** single-file programs, stdout compared to the expected output;
- Cargo/FFI labs as **pasted evidence questions**, done in a throwaway folder as in the Claude Code course.

**Teaching tips from the outline, kept:**
- show sizes and layout with `size_of` to prove there's no overhead;
- no doubly linked list on day 1;
- compiler errors are the curriculum: many questions start from a real `rustc` error message.

## 4. Toolchain: needs an install and an app change
- **Rust isn't installed.** The proposed install is `winget install Rustlang.Rustup`, then `rustup default stable` (about 5 minutes).
  - The default `x86_64-pc-windows-msvc` target uses the Visual Studio linker that's already installed.
  - Adds clippy and rustfmt.
- **The Study App doesn't support Rust yet.** The language list is cpp | c | python. Adding it means:
  - the runner: `rustc --edition 2021 src.rs -o exe`, single-file only, no crates. Edition 2024 if the installed rustc supports it.
  - the importer and `validate --run-code`;
  - syntax highlighting and labels in the desktop and phone UIs;
  - a test on each side (rule 11).

  That's about half a day of work, done before writing lessons so every sample gets compiled.
- **Programs that need crates** (cxx, bindgen, `rand`) can't run in the Run button. They become evidence labs with Cargo.
- **The phone has no Run**, as in every course. "Does this compile?" questions work fine on the phone.

## 5. Pipeline (when approved)
1. **Toolchain:** install rustup; add Rust to the runner and validator, with tests on both sides.
2. **topic-researcher:**
   - verifies and summarizes the sources above, cloning the Comprehensive Rust repo for exact structure and license;
   - writes to `topics/rust-for-cpp_collection/sources/`.
3. **topic-analyst:** subtopics, coverage, conflicts; version notes (edition 2021 vs. 2024, Rust release of each feature).
4. **topic-study-programmer:** plan, lessons, labs, exams and final; `validate --run-code` with `rustc`.
5. **Wrap-up:** import, add to the launcher and the APK, update the README, commit and push.

The `cpp-concurrency` course, being built now, has a parallel day 15 on Rust concurrency, and the two can link to each other.

## 6. Decisions needed
1. **Length:** 18 days × 75 min (proposed), or shorter (e.g. 12 days: modules 1–3 plus a compact module 4).
2. **Toolchain:** OK to install rustup and add Rust to the Study App (needed for runnable code).
3. **Optional parts:** `no_std`/embedded and `async` Rust (tokio): both left out in this proposal. Add either as an extra day?
4. **Order:** start after `cpp-concurrency` is finished (proposed, one pipeline at a time), or in parallel.
5. **Slug:** `rust-for-cpp`, public on GitHub like the other courses.
