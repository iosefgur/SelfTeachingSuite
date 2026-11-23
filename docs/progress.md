# Project status — 2026-11-23

## Completed
- **Agents & skills**: researcher, analyst, study-programmer, teacher, android-programmer;
  skills for research, curriculum, teaching, progress, study-app, android-app.
- **Desktop Study App** (`apps/studyapp`, 64 pytest passing): import/validate, adaptive
  sessions, auto-grading, exams, teacher CLI (pending/grade/note/status), Run button
  (MSVC/GCC/Clang/Python, local only), multi-course start page via `study.cmd`, code line
  numbers + clickable compiler errors, right-to-left (Hebrew) layout, read-aloud
  (browser speechSynthesis; skips code), `publish` / `sync-drive` for phone sharing.
- **Courses imported**: `cpp-for-c-programmers` (21 days, 264 q), `coding-interview`
  (14 days, CTCI-based, 215 q, 74 verified programs), `bava-kamma` (daf 65 in Hebrew:
  Gemara/Rashi/Tosafot from he.wikisource, 65 q), plus the `demo-graph-basics` sample.
  No real students yet.
- **Android app** (`apps/studyapp-android`, 95 vitest passing): TypeScript core with
  golden parity against the Python code, Capacitor 8 shell reusing the web UI, on-device
  SQLite, native TTS, debug APK (~14 MB, 3 bundled courses) verified offline on emulator
  `Medium_Phone_API_37.0` (phase B).

## Architectural decisions
- Agents communicate only through files; the main session orchestrates.
- `tools/progress.py` is the single metrics implementation; the phone port must match it.
- Phone sharing is **file-based through an ordinary shared Google Drive folder** — the
  user has no Google Cloud access. Course = `courses/<slug>.study.zip`; students send
  progress zips to `inbox/`; the PC writes `feedback/<student>/<slug>.feedback.zip`.
  One writer per file, append-only event logs (schema v1), never a shared DB.
  The Drive REST/OAuth code (`GoogleDriveStore`, `SyncDriver`) exists but is dormant.
- Desktop UI is not forked: the phone injects `window.STUDYAPP_TRANSPORT` / `STUDYAPP_TTS`.
- Copyrighted books are summarized, never copied; public-domain texts may be quoted.

## Active bugs / unverified
- **Phase C (file-based sharing) not verified end-to-end**: the agent stopped at a usage
  limit during its final test run. Code, `DRIVE_SHARING.md` and a rebuilt APK exist and
  all tests pass, but the emulator round trip (course → progress → `sync-drive --inbox`
  → grade → feedback on phone) has no evidence. Persistable URI access to Drive files untested.
- Teacher grades read from `grades.jsonl` skip the hint cap that the CLI `grade` applies.
- Re-grading updates the DB but not the append-only `answers.jsonl`.
- Daf Yomi portal links (ids 2917/2918) were inferred, never opened.
- No Hebrew voice installed locally; read-aloud needs Edge online voices or a Windows voice.
- Only MSVC available — GCC/Clang paths untested. Run is unavailable on the phone (no Pyodide).
- Answer keys are inside the phone's course package (acceptable for self-study only).
- Test servers may linger on ports 8765/8791/8792; the emulator may still be running.

## Next steps
1. Re-run the phase C round trip on the emulator, then on a real phone with the Drive app.
2. Release build: app icon + signing keystore (kept out of the repo).
3. Decide on Pyodide (Python Run on phone, +10–20 MB).
4. Build the remaining courses: Python (14 d), Git (7 d), CMake (10 d).
5. Commit regularly (the project is under git on `main`).
