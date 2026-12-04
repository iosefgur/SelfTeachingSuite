# Project status — 2026-12-04

## Completed
- **Agents and skills:** researcher, analyst, study-programmer, teacher, android-programmer, plus their skills.
- **Desktop Study App** (`apps/studyapp`, 85 pytest):
  - Lessons, adaptive sessions, exams, auto-grading, the teacher CLI, and the Run button.
  - The multi-course start page, opened with `study.cmd`.
  - Clickable references:
    - `[S###]` opens a panel with the source's overview and where to read it.
    - `▶ Check: L##-Q#` opens a panel with the question.
    - Neither navigates away; links inside a panel open in a new tab.
    - Library PDFs and text files are served; e-books are named with their folder.
- **Courses:**
  - `cpp-for-c-programmers` (264 questions)
  - `coding-interview` (215 questions)
  - `claude-code-advanced` (21 days, 217 questions, labs as evidence questions)
  - `bava-kamma` (local only, git-ignored)
  - `demo-graph-basics`
- **Android app** (`apps/studyapp-android`, 112 vitest):
  - A Capacitor app, held to the Python app by golden parity tests.
  - The debug APK has 3 bundled courses.
- **Phone ↔ PC through a shared Drive folder:**
  - Courses go to the phone; the phone's progress comes back to the PC's inbox.
  - Feedback goes to the phone, and it now also carries the PC's study history (manifest v2).
- **Self-teaching mode:**
  - The student grades their own open answers: Got it, Partly or Missed, recorded with grader `self`.
  - It adds a new `self_grade` event.
  - Teacher wording is hidden.
- **`sync-phone.cmd`:** one double-click publishes every course and runs `sync-drive`. It remembers the folder in `topics/drive-folder.txt` (git-ignored).
- **GitHub:** public repo `iosefgur/SelfTeachingSuite`, MIT license, README. Main is pushed up to `0c7aff8`. `5dd90a6` (`sync-phone.cmd`) is committed locally but not pushed.

## Architectural decisions
- Agents communicate only through files; the main session orchestrates.
- `tools/progress.py` is the single metrics implementation. The phone's port must match it (golden tests). A schema change is made on both sides in the same change.
- Drive sharing is file-based, with one writer per file. PC → phone history goes inside the feedback zip, with deterministic desktop event ids. It is never echoed back.
- On scores, a teacher's grade always wins over a self-grade.
- Books are summarized, never copied (quotes of 2 sentences at most).
- The Claude course tests concepts only. It never tests volatile numbers, flags newer than 2.1.318, or items marked UNVERIFIED.

## Active bugs / unverified
- **Not yet tested on a real phone:** the Drive round trip, PC → phone progress, and self-teaching mode are covered by tests only.
- **Self-teaching set only on the phone:** if it's on only on the phone, its answers sit in the PC's `pending` until the self-grade arrives.
- **Grading gaps:** grades from `grades.jsonl` skip the hint cap, and re-grading doesn't update `answers.jsonl`.
- **Unverified lab facts:** some facts in the Claude labs are marked as unverified (a declined `.mcp.json` record, `CLAUDE_PROJECT_DIR`).
- **Toolchain and phone limits:** MSVC is the only compiler installed; there is no Run on the phone; answer keys ship inside the phone packages.

## Next steps
1. Push `5dd90a6`. Install Google Drive for desktop, run `sync-phone.cmd` and install the new APK, then test PC ↔ phone on the device.
2. Decide whether `bava-kamma` should be published to the shared Drive folder, and whether to bundle it in the APK.
3. Dry-run Claude course Lab 1. Spot-check the answers that depend on interpretation (Q-L03-2, F-Q29, W3-Q3).
4. Release build (icon, keystore); decide on Pyodide for Run on the phone.
5. Next courses: Python (14 d), Git (7 d), CMake (10 d).
