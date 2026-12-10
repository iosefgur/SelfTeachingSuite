# Self-Teaching Suite

Turn a topic into a personal course you can actually finish: **research → curriculum →
adaptive teaching → measured progress.** Claude Code agents research a topic from your own
books and the web, design a 7–30 day course with lessons and exams, and a local Study App
teaches it, grades your answers and schedules repetitions where you are weak.

Everything is plain Markdown and JSON on disk, so every step can be read, checked and resumed.

## Courses in this repository

| Course | Length | Questions | Notes |
|---|---|---|---|
| `claude-code-advanced` | 21 days × 75 min | 217 | Advanced Claude Code for experienced engineers: context, CLAUDE.md, permissions and hooks, skills and MCP, subagents and worktrees, headless/CI/Agent SDK, autonomy and governance, plus a capstone. Hands-on labs in disposable git worktrees. |
| `cpp-for-c-programmers` | 21 days × 45 min | 264 | Modern C++ for experienced C programmers, with runnable examples. |
| `cpp-concurrency` | 15 days × 75 min | 220 | Concurrency in modern C++20 (MSVC): threads and `jthread`, locks and deadlock, condition variables, latch/barrier/semaphore, futures, thread pools, the memory model and atomics, lock-free code, parallel algorithms. |
| `rust-for-cpp` | 18 days × 75 min | 249 | Rust for C/C++ programmers (edition 2024): Cargo, ownership and borrowing, traits and generics, enums and errors, testing, concurrency, `unsafe` and FFI, plus a capstone port. Runnable Rust needs `rustup`. |
| `coding-interview` | 14 days × 60 min | 215 | Interview problem solving based on *Cracking the Coding Interview*, in modern C++. |
| `leetcode-algorithm` | 14 days × 60 min | 175 | A fixed 5-step procedure for choosing a method, practised on 50 LeetCode problems (10% easy, 60% medium, 30% hard), with a complete C++20 implementation of every method. |
| `demo-graph-basics` | 7 days × 30 min | 35 | Small sample course, also the test fixture. |

Each course lives in `topics/<slug>_collection/`. The `sources/` folder holds one summary per
source; every lesson fact cites one, e.g. `[S021]`. `plan/` holds the subtopic map, the day-by-day
plan, the lessons and the exams.

## Quick start (Windows)

Requirements: Python 3.11+. Run code questions need a C/C++ compiler (MSVC, GCC or Clang) for
the C and C++ courses, and Rust (`winget install Rustlang.Rustup`) for `rust-for-cpp`; Python questions
use the app's own Python.

1. Double-click **`study.cmd`**. The first time, it installs the Python packages from
   `apps/studyapp/requirements.txt`.
2. The browser opens the start page at `http://127.0.0.1:8765/`. Enter your name and pick a course.
   A course is imported into its local database the first time it is opened.
3. Study: each session starts with the repetitions you need, continues with the day's lesson
   and its check questions, and ends with a quiz or exam.

`study.cmd --shortcut` adds a desktop shortcut. On other systems, run `python -m apps.studyapp app`.

## The Study App

A local FastAPI + SQLite app with a plain JavaScript UI (`apps/studyapp/`).

- **Adaptive sessions:** due repetitions come before new material. The number of repetitions per
  subtopic follows recent accuracy (`ceil(5 × (1 − accuracy))`), and two misses in a row bring a
  remedial explanation and an easier question.
- **Grading:** multiple-choice, true/false and short answers are graded automatically. Explanations
  and lab evidence go to the teacher queue (`pending` / `grade`). Answer keys stay hidden until
  you answer. **Self-teaching is the default** ("I'm teaching myself" on the dashboard; phone: Settings): after an
  open answer you see the model answer and grading notes and grade it yourself (Got it / Partly /
  Missed); it counts at once, like a teacher's grade. Untick it to send open answers to a teacher instead.
- **Run button:** code questions and "Try it" examples compile and run locally (C++20, C17,
  Python 3) in a temporary folder with time limits. `--no-run` turns it off.
- **References:** click a citation such as `[S021]` to see what the source is and where to read it.
  Web pages and library PDFs open in a new tab, so a lesson or exam is never interrupted.
- **Read-aloud** and a **right-to-left** layout for Hebrew courses.
- **Safety:** the server listens on 127.0.0.1 only and checks the Host and Origin headers.
- **Phone:** an offline Android app (`apps/studyapp-android/`, Capacitor) reuses the same UI.
  Courses and progress travel as files through a shared Google Drive folder, with no Google API
  ([teacher guide](apps/studyapp/DRIVE_SHARING.md), [Android README](apps/studyapp-android/README.md)).

## Building a course with Claude Code

Open the project in [Claude Code](https://code.claude.com/docs). The agents in `.claude/agents/`
work together through files, never hidden memory:

| Agent | Role |
|---|---|
| `topic-researcher` | Summarizes books in `library/` first, then authoritative web sources, into `sources/S###-*.md` |
| `topic-analyst` | Designs the plan, lessons and exams in `plan/`; asks the researcher for gaps |
| `topic-study-programmer` | Builds and maintains the Study App |
| `topic-teacher` | Teaches in chat or reviews app answers, grades open answers, writes notes |
| `topic-android-programmer` | The Android app and file-based sharing |

Ask, for example, *"Build a 14-day course on Rust for C++ programmers"*. The formats and rules are
in `.claude/skills/`, and the project rules are in [CLAUDE.md](CLAUDE.md).

Put your own books in `library/` (git-ignored: books stay on your machine). Summaries are written
in the agents' own words with short quotes only.

## Commands

```bash
python -m apps.studyapp app                                   # start page for all courses (= study.cmd)
python -m apps.studyapp import   --topic <slug>               # plan/ → suite/study.db
python -m apps.studyapp validate --topic <slug> --run-code    # check formats and run every solution
python -m apps.studyapp serve    --topic <slug> --open        # one course only
python -m apps.studyapp status | pending | grade | note --topic <slug> ...   # teacher tools
pytest apps/studyapp/tests                                    # desktop tests
cd apps/studyapp-android && npm test                          # phone tests
```

## Repository layout

```
apps/studyapp/            desktop Study App (Python, FastAPI, SQLite, vanilla JS)
apps/studyapp-android/    Android app (Capacitor, TypeScript)
tools/progress.py         the one implementation of the progress metrics
topics/<slug>_collection/ a course: index.md, sources/, plan/ (lessons, exams)
.claude/                  agents and skills for building and teaching courses
docs/progress.md          project status and next steps
study.cmd                 double-click launcher for students
```

Not in the repository (git-ignored): `library/` books, the course databases
(`topics/*/suite/*.db`, rebuilt by `import`), students' progress folders and `topics/launcher.json`.

## License

[MIT](LICENSE). The books in `library/` are not part of the repository; course sources summarize them in our own words.
