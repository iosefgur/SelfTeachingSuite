# Project status — 2026-12-22

## Completed
- **Pipeline:** five agents (researcher, analyst, study-programmer, teacher, android-programmer), each with a skill; they hand off through files.
- **Desktop Study App** (`apps/studyapp`, 118 pytest): lessons, adaptive sessions, exams, auto-grading, teacher CLI, Run for C/C++/Python/Rust, multi-course start page (`study.cmd`), source and check side panels.
- **Courses:** cpp-for-c-programmers, coding-interview, claude-code-advanced, cpp-concurrency, rust-for-cpp, advanced-cpp, leetcode-algorithm, git, cmake, demo-graph-basics; bava-kamma is local only (git-ignored, never on Drive).
- **Android app** (`apps/studyapp-android`, 162 vitest): Capacitor, offline, held to the PC by golden parity tests. Drive sharing of courses, progress and feedback; self-teaching on by default. The debug APK is copied to `android_install/` after each build (`npm run apk:copy`).
- **Repetition control (PC + phone):** mode normal/light/off, per-session cap (8), snooze per subtopic, new lessons not blocked. Settings are per device; formula and metrics unchanged.
- **Restudy and lectures:** any lesson without questions; lecture scripts for all 116 lessons (`plan/lectures/`), reviewed so they give no answers away. Player: time line, ±15/60 s jumps, repeat sentence/paragraph, loop part, play-all across lessons, resume, driving mode. Offline MP3 export with `lecture-audio`.

## Architectural decisions
- `tools/progress.py` is the only metrics implementation; the TypeScript port must match it.
- Re-grades are appended as `regrade` records; a teacher's grade beats a self-grade.
- Drive: plain files, one writer per file, event schema v1. Course package schema 5 (phone accepts 4–5).
- Books are summarized, never copied. C++ targets MSVC `/std:c++20`; concurrency questions grade only deterministic output.

## Active bugs / unverified
- Nothing has been run on a real phone: Drive round trip, self-teaching, lectures.
- Phone lectures: media/headset buttons don't reach native TTS; speech may stop with the screen off.
- No offline Hebrew voice for MP3s. Giveaway review of rust-for-cpp and coding-interview lectures was sampled only. coding-interview L17 has an unsourced "about 1 MB" stack claim.
- advanced-cpp final has 46 questions; its full `validate --run-code` takes ~15 min.
- Open research requests: coding-interview RR-005, RR-006.
- git/cmake: some topics are overview-only (hooks, LFS, vcpkg, real builds only in optional labs).
- Phone has no Run; answer keys ship inside phone packages.

## Next steps
1. Install the 2026-12-22 APK before publishing to Drive (older builds reject schema 5); test lectures and PC ↔ phone sync on the device.
2. Pilot a week of advanced-cpp or leetcode-algorithm; pilot cmake.
3. Release build (icon, keystore); decide on Pyodide for phone Run.
4. Next course: Python (14 d), with lecture scripts and a giveaway review.

Older detailed notes: git history of this file.
