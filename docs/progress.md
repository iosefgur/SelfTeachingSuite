# Project status — 2026-12-04

## Completed
- **Agents & skills**: researcher, analyst, study-programmer, teacher, android-programmer;
  skills for research, curriculum, teaching, progress, study-app, android-app.
- **Desktop Study App** (`apps/studyapp`, 85 pytest passing): import/validate, adaptive
  sessions, auto-grading, exams, teacher CLI, Run button (MSVC/GCC/Clang/Python, local),
  multi-course start page (`study.cmd`), RTL layout, read-aloud, `publish` / `sync-drive`.
  **Clickable references (`citations.py`, 71 tests):** `[S###]` and `▶ Check: L##-Q#` open an
  in-page panel (source overview + where to read it; or the check question's text) and never
  navigate, so lessons and exams aren't interrupted; panel links open in a new tab (library PDFs
  via `/library/<path>`: PDFs at their page and .txt/.md only; e-books such as .mobi are named
  with the chapter and their folder on the PC). `app.js`/`app.css` load with `?v=<mtime>`.
  Verified by clicking in headless Chrome (2026-12-04).
  Phone: same links; library PDFs show as "on the PC".
- **Courses imported**: `cpp-for-c-programmers` (21 d, 264 q), `coding-interview` (14 d,
  215 q), `bava-kamma` (Hebrew, 65 q; local only, not in git), `demo-graph-basics`. No real students yet.
- **Android app** (`apps/studyapp-android`, 112 vitest passing): Capacitor shell, golden
  parity with Python, debug APK verified offline on the emulator (phase B).
- **`claude-code-advanced` course (imported 2026-12-03; committed on branch `claude-code-course`)** — from
  `library/ClaudeCode/claude_course.md`. User decisions (2026-12-03): 7 modules + ch. 34
  capstone, 21 days × 75 min, ~217 questions; labs graded as pasted **evidence questions**
  done in disposable worktrees `..\sts-lab-<n>` (never the main checkout); hooks/parsers as
  auto-graded Python code questions; Lab 6 (CI bot) is a local dry run; the z-library
  *Mastering Claude* PDF is **not cited**.
  - `sources/`: S001–S018 handbook (Soldani, CC BY 4.0, rated B, baseline 2.1.322),
    S020 Anthropic Skills guide, S021–S037 code.claude.com docs (A), S038 cookbooks, S039
    anthropics/skills. `index.md` lists conflicts and gaps.
  - `plan/`: `subtopics.json` (ST01–ST21), `teaching_plan.md`, `lesson_specs.md`, and
    lessons L01–L16, exams Q-L01–Q-L16, W1–W3, final (42 q). **217 questions, 43 programs;
    `validate --run-code` OK, import 0 problems, every subtopic ≥ 8 questions.** Added to
    Joseph's courses in `topics/launcher.json`.

- **PC progress reaches the phone (2026-12-04, user decision; not committed yet)**: `sync-drive` exports each
  student's desktop-originated history (`event_id IS NULL`; phone rows never) as v1 events with device
  `desktop` and uuid5 ids into `feedback/<s>/<course>.feedback.zip` (manifest **v2**: member
  `students/<s>/<course>/events-desktop.jsonl`, `desktop_events`, `desktop_start_date`; also for students
  without a phone; copy kept in `students/`). "Get teacher feedback" applies it on the phone
  (`desktopEvents.ts`, idempotent via `desktop_events`, never in `device_events`); progress parity with the
  PC checked by `golden/desktop_sync.json` and a real round trip. The PC's inbox refuses device `desktop`.
  `grade` of a desktop answer also writes a grade event. Joseph: same name on phone and PC; run `sync-drive`,
  then Get teacher feedback / Get progress from the PC.
- **Self-teaching mode (2026-12-04; not committed yet)**: per student (`students.profile.self_teaching`,
  dashboard toggle; phone: Settings). Open answers (practice, repetitions, exams after submit) show the model
  answer + grading notes, then Got it / Partly / Missed → grader `self`, scored at once (hint cap kept), never
  in `pending`; tutor wording hidden; phone button "Get progress from the PC". New student event `self_grade`
  (v1 additive, both sides + tests); each answer is self-graded on the device where it was given.

## Architectural decisions
- Agents communicate only through files; the main session orchestrates.
- `tools/progress.py` is the single metrics implementation; the phone port must match it.
- Phone sharing is file-based through a shared Google Drive folder (one writer per file).
- PC → phone progress travels inside the feedback zip (PC is the only writer); desktop event ids are
  deterministic; a desktop answer event can be re-sent with a newer score under the same id.
- Self-grades: `self_grade` event (not a deferred answer event), so exams and later grading work the same;
  a teacher grade always wins over a self-grade.
- Copyrighted books are summarized, never copied; public-domain/CC BY texts may be quoted.
- Claude Code course: test concepts and decision rules, never volatile numbers, disputed
  facts, flags newer than the installed 2.1.318, or items marked UNVERIFIED/[unsourced].
  Lab setup files are written BOM-free (`Set-Content -Encoding ascii`).

## Active bugs / unverified
- Lab facts not confirmed by any source (marked, not tested): file that records a declined
  `.mcp.json` server; `CLAUDE_PROJECT_DIR` in the hook environment (L15); whether
  `Read(./.env)` also blocks PowerShell `Get-Content`.
- Phase C (Drive sharing) round trip unverified on emulator/phone; PC→phone progress and self-teaching
  mode verified by tests only (not yet on a device).
- A phone-only self-teaching setting is not known to the PC: its pending answers show in `pending` until the
  phone's `self_grade` arrives (tick the mode on the PC too).
- `grades.jsonl` grades skip the hint cap; re-grading doesn't update `answers.jsonl`.
- Only MSVC available; no Run on the phone; answer keys ship in phone packages.

## Next steps
1. Merge branch `claude-code-course` (commits aaab7ea, 781467c) into `main`, or keep it
   for review; restart `study.cmd` (the running hub predates the link change).
2. Check the source panel in the browser; dry-run Lab 1 to verify the lab steps.
3. Spot-check answer keys resting on interpretations (Q-L03-2 load rule; abridged
   `permission_denials` / `usage` fields in F-Q29 and W3-Q3).
4. Re-run the phase C round trip; release build (icon, keystore); decide on Pyodide.
5. Remaining courses: Python (14 d), Git (7 d), CMake (10 d).
