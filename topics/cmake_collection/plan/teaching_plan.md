# Modern CMake: from copy-paste to confident builds — 10-day plan (intermediate, 75 min/day)

Audience: experienced C/C++ programmer on Windows who has copied CMakeLists.txt files and now wants to understand,
write and repair them. Tools: CMake 4.4.4, Ninja 1.13.2, Visual Studio 18 (2026) with MSVC 19.51.
Exercises are small Python programs that drive the real `cmake` in a temporary directory; the student edits only the CMake
part. They configure and inspect, they never compile C++. Real builds happen in the optional terminal labs, which grow one
small project, **logstat** (library, program, tests, installed package), from lesson to lesson.

Every project of the course starts with `cmake_minimum_required(VERSION 3.25...4.4)`: 3.25 is the first version with `block()`,
`return(PROPAGATE)` and workflow presets [S006][S007] and is shipped with Debian 12 [S026]; 4.4 is the version the course was
tested with, and it sets the policies without forbidding newer versions [S006].

## Learning goals
By day 10 the student can:
1. Separate configure, generate and build, and look up what CMake decided (ST01).
2. Choose generator, configuration and terminal on Windows (ST02).
3. Write the version line and react correctly to policy messages (ST03).
4. Read and write CMake code without quoting and list surprises (ST04), with functions that return values (ST05).
5. Say why a `-D` value is ignored, and define good options (ST06).
6. Choose target types (ST07) and place every setting as PRIVATE, PUBLIC or INTERFACE (ST08).
7. Split a project into directories without global settings and globs (ST09).
8. Use generator expressions where `if()` is too early (ST10), and keep standard, warnings and sanitizers per target (ST11).
9. Generate files that are rebuilt exactly when needed (ST12).
10. Build a DLL, and a program that finds it (ST13).
11. Register, select and group tests (ST14), and give a team one command line with presets (ST15).
12. Use packages (ST16), and install a library so that others can use it with `find_package` (ST17).

## Schedule
| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02, ST03 | Q-L01 |
| 2 | new | L02 | ST04, ST05, ST06 | Q-L02 |
| 3 | new | L03 | ST07, ST08, ST09 | Q-L03 |
| 4 | new | L04 | ST10, ST11 | Q-L04 |
| 5 | review | — | ST01–ST11 | W1-review |
| 6 | new | L05 | ST12, ST13 | Q-L05 |
| 7 | new | L06 | ST14, ST15 | Q-L06 |
| 8 | new | L07 | ST16, ST17 | Q-L07 |
| 9 | review | — | ST01, ST03, ST05, ST07–ST09, ST12–ST17 | W2-review |
| 10 | exam | — | ST01–ST17 | final |

### Day notes
- **New day (75 min):** due repetitions 15 (20 %), lesson 27–31, check questions 17–19, quiz 12–15.
  Exact minutes per lesson: `lesson_specs.md`, section 4.
- **Day 1:** nothing is due yet; use the 15 minutes to try the Run button and as a buffer.
- **Day 3 is the most important one:** usage requirements carry the rest of the course. If time runs out, do the quiz first
  thing on day 4.
- **Day 5:** the language, the cache and the target model are complete, so the first review stands here, before the Windows and
  packaging half. Repetitions 15, W1 (15 questions) 34, going over mistakes 26.
- **Day 9:** repetitions 15, W2 (18 questions, two thirds of them on ST12–ST17) 43, going over mistakes 17.
- **Day 10:** final (34 questions) 66, going over mistakes 9.
- **Optional labs:** one per lesson, 15–20 min, ungraded, outside the 75 minutes, in **Developer PowerShell for VS** and in the
  folder `cmake-lab` of the home directory. They build on each other.

## Assessment policy
A quiz per lesson, two reviews, one final; 164 questions, at least 9 per subtopic, 33 of them runnable CMake exercises.
Pass mark 70 %. Mastery rules: see the progress-tracking skill
(`repetitions_required = ceil(5 × (1 − recent_accuracy))`). Exercises are graded by rubric, not only by output: a solution with
directory-wide commands (`include_directories`, `CMAKE_CXX_FLAGS`, …) that prints the right text earns at most 0.5.
"Explain" questions need the reason, not only the right command. Short answers are compared without regard to letter case,
so no short answer depends on it.

## Weak areas / flagged subtopics
- **ST13 (DLLs):** three main sources; the exercise shows where files go, but only the optional lab loads a DLL.
- **ST16 (dependencies):** vcpkg was not run for this course, only its documented mechanism is tested [S019]. FetchContent exercises use
  a local copy; a real download was not tried.
- **ST09 (structure):** the directory layout is a convention from B-rated sources [S026][S030]; questions accept any reasoned layout.
- **ST11 (compiler settings):** GCC and Clang flags come from documentation only; just MSVC was used for real builds. Sanitizers are
  tested as CMake settings, not run.
- **Web sources** were mostly read as extracted summaries (see `index.md`). Exercises, labs and the less obvious behaviour were
  checked on CMake 4.4.4 during design (`lesson_specs.md`, section 10).

### Not tested (short overview in L07, or not covered)
- Overview only: CPack (one source, not tried), C++20 modules, precompiled headers, unity builds, ccache and other compiler
  launchers (one source, no measurements), `.cps` package files.
- Mentioned without details: running AddressSanitizer with MSVC, `--trace`, GoogleTest (the idea of `gtest_discover_tests` **is** tested), `block()`.
- Not covered: features of CMake 4.5, cross-compiling, CUDA and other languages, writing Find modules, dependency providers,
  CDash, the set-up of a particular CI service, clangd and clang-tidy configuration.
