# Project status — 2026-12-22

## Completed
- **Agents and skills:** researcher, analyst, study-programmer, teacher, android-programmer, each with its skill.
- **Desktop Study App** (`apps/studyapp`, 100 pytest): lessons, adaptive sessions, exams, auto-grading, teacher CLI, and a Run button for C, C++, Python and Rust. The multi-course start page opens with `study.cmd`. `[S###]` and `▶ Check` links open side panels; library PDFs are served.
- **Courses:** `cpp-for-c-programmers` (264 q), `coding-interview` (215), `claude-code-advanced` (21 d, 217), `cpp-concurrency` (15 d, 220), `rust-for-cpp` (18 d, 249), **`advanced-cpp`** (new: 14 d, 11 lessons, 206 q, 102 programs, sources S001–S034), **`leetcode-algorithm`** (new 2026-12-10: 14 d, 11 lessons, 175 q, 50 LeetCode problems 5/30/15 easy/medium/hard, sources S001–S039), **`git`** (new 2026-12-11: 7 d, 5 lessons, 123 q, 24 runnable exercises that drive real Git from Python, sources S001–S029), **`cmake`** (new 2026-12-12: 10 d, 7 lessons, 164 q, 33 runnable exercises that drive the real CMake 4.4.4 from Python with a stand-in compiler, optional logstat terminal labs, sources S001–S032), `bava-kamma` (local only, git-ignored, never published to Drive), `demo-graph-basics`.
- **Android app** (`apps/studyapp-android`, 116 vitest): a Capacitor app held to the Python app by golden parity tests. The debug APK bundles 10 courses, including advanced-cpp, leetcode-algorithm, git and cmake (`DEFAULT_BUNDLE` in `scripts/build-web.mjs`).
- **Phone ↔ PC through Drive:** courses, progress, feedback and PC history (manifest v2). Self-teaching mode (`self_grade` event), **on by default** since 2026-12-08 (untick to use a teacher). `sync-phone.cmd` does it in one click.
- **Repetition control + Restudy/lectures (2026-12-22, PC and phone):** per-student repetition mode normal/light/off, per-session cap (default 8), snooze per subtopic (Skip today / 3 / 7 days), new lessons no longer blocked by struggling subtopics (setting). Metrics/formula unchanged; settings and snoozes are per device (not synced, event schema v1 unchanged). Restudy screen: any lesson without questions; 🎧 lecture player plays `plan/lectures/L##-lecture.md` (format in curriculum-design §8) or falls back to the lesson text. `lecture-audio` exports offline MP3s (Windows voices + lameenc) to `suite/audio/` (git-ignored). Course package schema 5; phone accepts 4 and 5. Lecture scripts exist for every lesson of every course (116, mostly 15–25 min), reviewed against each course's questions so they give no answers away (~230 passages rewritten; rust-for-cpp and coding-interview were sampled, not read line by line).
- **Library index:** `tools/library_index.py` with `tools/tests` (5 pytest). Agents have `model:` and report-size limits (see `ClaudeModeSetup.md`).
- **GitHub:** `iosefgur/SelfTeachingSuite`, MIT. `main` is pushed to origin.

## Architectural decisions
- Agents talk only through files; the main session orchestrates. The proven course pipeline: researcher plus one gap round, then analyst design (`lesson_specs.md`), parallel lesson writers, parallel quiz and exam writers, `validate --run-code`, `import`.
- `tools/progress.py` is the single metrics implementation; the TypeScript port must match it.
- A re-grade is appended to `answers.jsonl` as a `regrade` record that replaces the original in the metrics (PC and phone).
- Drive sharing is file-based, one writer per file. A teacher's grade beats a self-grade.
- Books are summarized, never copied. Repo sources are summarized only; one cannot be the sole source of a tested fact.
- C++ courses target MSVC `/std:c++20`. C++23 features (`std::generator`, `std::expected`, `ranges::to`) appear only as text previews.
- Concurrency questions grade only deterministic output. Rust error codes come from probes.

## Active bugs / unverified
- The Drive round trip, PC → phone progress and self-teaching are covered by tests only, not run on a real phone.
- advanced-cpp: the final has 46 questions (23 subtopics × 2, so the 40 cap can't hold; about 60 min); L05 examples run 55–70 lines. "Lapsed listener" leans on a C-rated source (untested).
- Full `validate --run-code` for advanced-cpp takes about 15 min (MSVC compiles plus antivirus scanning).
- Research requests still open: coding-interview RR-005 (longest common prefix has no good source) and RR-006 (check the 108 LeetCode links by hand). New sources from 2026-12-11 aren't used in lessons yet.
- git: pull requests were researched for GitHub only; hooks, submodules, LFS and SSH are an untested overview; web pages were read as summaries. Its exercises start many processes: 1–4 s idle, 5–15 s on a busy PC (Python run limit raised to 20 s).
- cmake: exercises only configure (stand-in compiler, 0.2–3 s); real builds are in the optional labs only. ST13 (DLLs) has three main sources; vcpkg and a real FetchContent download were not tried; GCC/Clang flags are from docs only. Lab C++ files are tagged `text` because `validate` cannot compile them without CMake-provided definitions.
- Some Claude-lab and Rust facts are still marked unverified. MSVC is the only C/C++ compiler, the phone has no Run, and answer keys ship inside phone packages.

## Next steps
0. Install the 2026-12-22 APK before publishing courses to Drive (older phone builds reject package schema 5). Try lectures on the phone, also with the screen off. New courses: write lecture scripts after the exams, then an answer-giveaway review (curriculum-design §8). No offline Hebrew voice on this PC for MP3s.
1. Install the new APK; test PC ↔ phone on the device with `sync-phone.cmd`.
2. Run a pilot week of advanced-cpp or leetcode-algorithm (both are in the launcher).
3. Release build (icon, keystore); decide on Pyodide for Run on the phone.
4. Next course: Python (14 d). Pilot the cmake course (add it to more students in `topics/launcher.json` as needed).
