---
name: study-app
description: Architecture and contract of the browser Study App that turns a topic's plan/ folder into an interactive teaching suite — package layout, SQLite schema, importer rules, REST API, browser screens and start/continue flow, grading (auto vs. teacher-pending), session builder, progress mirroring, the studyapp CLI used by topic-teacher, and required tests. Load before building, changing or operating the app.
---

# Study App

## 1. Architecture
```
Browser (student)  ⇄  FastAPI @127.0.0.1:8765  ⇄  SQLite  topics/<t>_collection/suite/study.db
                              │                         │
                              │ mirror every answer     └─ content imported from plan/
                              ▼
          topics/<t>_collection/students/<name>/answers.jsonl → tools/progress.py → progress.json/.md
                              ▲
   topic-teacher ── studyapp CLI (status / pending / grade / note / export)
```
The DB is the app's working store; the student folder is the mirror the
agents read. Both are written by one function, `record_answer()`, so they
cannot drift. Metrics come from `tools/progress.py` (imported, not copied).

## 2. Package layout
```
apps/studyapp/
  __main__.py          # CLI entry: import | validate | serve | app | start | status | pending | grade | note | export | publish | sync-drive
  hub.py               # `app` (study.cmd): one server for all courses, start page /, courses at /c/<slug>/
  launcher.py          # course discovery/status, remembered selection (topics/launcher.json); `start` = old console menu
  config.py            # topic → paths
  db.py                # connection, migrations runner
  migrations/001_init.sql
  importer.py          # plan/ → DB, writes suite/import_report.md
  sessions.py          # session builder (repetitions → lesson → assessment)
  grading.py           # auto-grading + pending queue
  restudy.py / lectures.py / audio.py  # restudy + lecture mode (read-only), lecture parsing + spoken text, MP3 export
  progress_bridge.py   # record_answer(), mirror to student folder, calls tools/progress.py
  events.py            # Drive sync protocol v1 (android-app skill §4): build/validate, read, merge/dedupe, grades
  drive.py             # publish (course package), sync-drive (merge phone events), grade/note → teacher/*.jsonl
  server.py            # FastAPI app + static files
  static/index.html, app.js, app.css
  tests/
  requirements.txt
```

## 3. SQLite schema (001_init.sql)
| Table | Key columns |
|---|---|
| schema_version | version, applied_at |
| content_meta | plan_hash, imported_at, period_days, daily_minutes |
| subtopics | id PK (ST##), title, weight, minutes, prerequisites JSON, retired |
| lessons | id PK (L##/L##R), title, subtopics JSON, body_md, chunks JSON, is_remedial, retired |
| plan_days | day PK, type (new/review/exam/buffer), lessons JSON, exam_id |
| exams | id PK (Q-L03, W1-review, final, R-ST05), kind (quiz/review/final/remedial), title, lesson_id |
| questions | id PK, lesson_id, exam_id, subtopic_id, type, difficulty, prompt_md, options JSON, accept JSON, answer_key, grading_notes, retired |
| students | id PK, name, slug UNIQUE, start_date, profile JSON, created_at |
| sessions | id PK, student_id, number, plan_day, started_at, ended_at, status (active/finished) |
| session_items | id PK, session_id, seq, kind (repetition_intro/lesson_chunk/question/exam/tutor_note), ref_id, status (todo/done/skipped) |
| exam_attempts | id PK, student_id, exam_id, session_id, started_at, submitted_at, score |
| answers | id PK, student_id, session_id, question_id, subtopic_id, exam_attempt_id NULL, response, hint_used, score NULL, grader (auto/teacher), feedback, answered_at, graded_at |
| tutor_notes | id PK, student_id, subtopic_id NULL, body_md, created_at, seen_at |

Indexes: answers(student_id, subtopic_id), answers(score) WHERE score IS NULL.

## 4. Importer rules
- Lessons: split `## Theory` into chunks at `###` or every ~250 words;
  check questions (`### L03-Q1` blocks with `- key: value` lines) become
  `questions` rows linked to the lesson.
- Exams: `## Questions` blocks joined with `## Answer Key` entries by ID.
- Question validation: ID unique; subtopic exists; type ∈ {mcq, true-false,
  short, explain, exercise}; difficulty ∈ 1..3; mcq has options + key letter;
  every question has an answer key. Failures → `import_report.md`.
- Upsert by ID; missing items → `retired = 1`; never touch student tables.
- Store `plan_hash`; `serve` warns if plan/ changed since last import.

## 5. Grading
| Type | Grader |
|---|---|
| mcq, true-false | auto: exact match → 1, else 0 |
| short | auto if normalized response (lowercase, trimmed, collapsed spaces) matches an `accept` entry → 1; otherwise **pending** |
| explain, exercise | always **pending** for topic-teacher |
- Hint used → max score 0.5.
- Pending answers show "awaiting tutor feedback" in the UI and count toward
  progress only once graded.
- `record_answer()` mirrors to `answers.jsonl` **only when scored** (auto,
  teacher or self), then runs `tools/progress.py update`.
- Graders (`answers.grader`, `progress_bridge.GRADERS`): `auto`, `teacher` (`grade`), `self`.
  `teacher` and `self` count the same in progress (score only; rule 10). Only a teacher grade is
  shown as "new feedback" (`feedback_seen = 0`).
- **Self-teaching mode** ("I am my own teacher", **on by default**): per student, `students.profile`
  `{"self_teaching": false}` turns it off (a missing key means on), toggled on the dashboard (`PUT /students/{slug}/settings`); on the
  phone it is a device setting (Settings). For open answers (explain, exercise incl. lab/evidence
  and code questions, short answers not in `accept`) in practice, repetitions and exams: after
  submitting (exams: after the whole exam), the model answer and grading notes are shown with
  **Got it (1) / Partly (0.5) / Missed (0)** → `POST /answers/{id}/self-grade` →
  `progress_bridge.self_grade()` (grader `self`, hint cap still applies, mirrored and progress
  recomputed at once; a self-grade can be changed, a teacher grade cannot). Not yet self-graded
  answers are listed on the dashboard ("Grade your own answers", `to_self_grade`), never in
  `pending`; the UI drops tutor wording and counters (tutor notes still show). Answers are
  self-graded on the device where they were given (phone answers on the phone → `self_grade`
  event, android-app skill §4).

## 6. Session builder (implements adaptive-teaching)
1. Plan day = days since `students.start_date` + 1 (capped at period length).
2. Unseen tutor notes first.
3. Repetitions: `progress.py due` order; per subtopic pick
   `repetitions_required` questions not answered in the last 3 sessions;
   difficulty 1 first for struggling, 2–3 otherwise. If > 4 subtopics are
   struggling, skip new material.
4. New lesson chunks for the plan day, each followed by its check questions.
5. Assessment: lesson quiz, or the day's review/final exam.
6. Continue = resume the active session at the first `todo` item.
Two consecutive 0 scores on a subtopic → insert the remedial lesson chunk
(if present) and an easier question next.

## 7. REST API (JSON, all under /api)
| Method & path | Purpose |
|---|---|
| GET /health | ok + topic + plan_hash freshness |
| GET /students | names for "continue" list |
| POST /students {name} | start: create student + student folder + profile.md |
| POST /students/{slug}/sessions | start or resume today's session → session id |
| GET /sessions/{id}/next | next item (lesson chunk HTML / question **without key** / exam) |
| POST /questions/{qid}/answer {session_id, response, hint_used} | grade or queue → score/feedback or `pending` (+ `self_grade: true` in self-teaching mode) |
| PUT /students/{slug}/settings {self_teaching} | self-teaching mode on/off (profile) |
| POST /answers/{id}/self-grade {score: 0, 0.5, 1} | self-teaching mode: the student grades an open answer → score, grader `self`, `attempt_score` |
| GET /questions/{qid}/hint | hint derived from grading notes (marks hint_used) |
| POST /exams/{eid}/attempts · POST /exam-attempts/{id}/submit | exam flow; feedback only after submit |
| GET /students/{slug}/progress | progress.json content for dashboard |
| GET /students/{slug}/notes | tutor notes; POST …/notes/{id}/seen |
| POST /sessions/{id}/finish | close session, write session file, lesson-done |
| GET /run/info | Run availability + toolchain per language |
| POST /run {language, code, stdin, question_id?} | compile & run; `matches_expected` only for non-exam questions |

## 7b. Repetition control, restudy and lectures (migration 005)
**Repetition settings** (per student, in `students.profile` next to `self_teaching`; `PUT /students/{slug}/settings`
accepts any subset, returns `{self_teaching, repetition_mode, session_repetition_cap, block_new_when_struggling}`;
`GET /students/{slug}` returns them as `repetition` plus `snoozed: [{subtopic_id, title, until}]`, and `due` is the
effective list). `tools/progress.py` and all metrics are unchanged; only what the session builder serves changes.
| Setting | Values | Effect |
|---|---|---|
| `repetition_mode` | `normal` (default) / `light` / `off` | light: max 2 questions per subtopic, intervals doubled (struggling every 2nd day, developing 2, proficient 6, mastered 14); off: no repetition items, no in-session remedial insertion |
| `session_repetition_cap` | int 0..100, default 8 | max repetition questions per session, weakest subtopics first (`due_list` order); 0 = no cap |
| `block_new_when_struggling` | bool, default false | true: no new lessons while > `MAX_STRUGGLING_FOR_NEW` (4) subtopics are struggling |
Pure functions to port (sessions.py): `repetition_settings`, `light_interval_days`, `due_for_mode`, `questions_for`,
`snoozed_ids`/`effective_due`, `snooze_subtopic`.
**Snooze** (table `repetition_snooze(student_id, subtopic_id, until)`): `POST /students/{slug}/snooze {subtopic_id, days 1..30}`
(UI: Skip today = 1, Snooze 3 / 7 days on the `repetition_intro` card, which carries `can_snooze`, `snooze_days`) →
`{subtopic_id, until, skipped_items}`; a subtopic is snoozed while `until > today`. Its unanswered `origin='repetition'`
items in the active session become `skipped`. `DELETE /students/{slug}/snooze/{subtopic_id}` brings it back. No answers are touched.

**Restudy** (read-only, no sessions/answers/progress change; screen `#/s/<slug>/restudy`, nav link + dashboard button):
`GET /restudy/lessons?student=<slug>` → `[{id, title, minutes, done, has_lecture, lecture_minutes, remedial, day}]`;
`GET /restudy/lessons/{id}` → `{id, title, minutes, html, has_lecture, ...}` (`html` = lesson without `## Check questions`,
`▶ Check` lines; citations and code "Try it" keep working);
`GET /restudy/lessons/{id}/lecture` → `{lesson_id, title, minutes, sources, fallback, note?, parts:[{heading, paragraphs:[{html, text}]}]}`;
`text` is the spoken form (no `[S###]`, no markdown). No script → `fallback: true` with the lesson prose (code/tables skipped).
The lecture player (`createPlayer` in app.js's readAloud block; play/pause/stop/speed, previous/next part, highlight,
continues across parts) uses the same voices as 🔊 Listen (`STUDYAPP_TTS` on the phone).
**Lecture player controls** (app.js + app.css only; no server/API change): `createPlayer(paras, onChange(state, paraIdx, unit), onEnd)`
cuts text into sentence-sized pieces ("units"); times are estimated from words (140 words/min / speed, recomputed on speed change).
API: `seekTo(fraction)`, `skip(±seconds)` (snaps to a piece start; past the end = end), `repeatPiece()`, `repeatParagraph()`,
`setLoopPart(bool)`/`loopPart`, `position()` → `{elapsedSec,totalSec,fraction,part,index,unit}`, `partMarks()`, `onEnd`
(fires only when the lecture runs out, not on stop); old methods unchanged. `readAloudApi.announce(text, done)` speaks "Next: ...".
UI (viewLecture): time line slider with part ticks, elapsed / total, current part title; ⏪15 / 15⏩ (long-press or Shift = 60 s),
↺ Sentence, ↺ Paragraph, 🔁 Loop part; keys Space, ←/→ 15 s, Shift+←/→ 60 s, PageUp/PageDown part, R (ignored in inputs).
Play all: Restudy list "▶ Play all from here" per lesson; lecture toggles "Auto-continue to next lesson" and "Include lessons
without a script" (localStorage `studyapp-lec-auto` / `-noscript`), "Lesson i of N"; position per student+course+lesson in
`studyapp-lec-pos:<base>:<student>:<lesson>` ("Continue from m:ss"), last lesson `studyapp-lec-last:...` (Resume on the Restudy list).
Driving mode (`studyapp-lec-drive`): `.lecture.driving` big high-contrast buttons, everything else hidden. Screen Wake Lock while
playing (re-acquired on visibilitychange) and Media Session metadata/handlers (play, pause, seekbackward/forward, previous/next
track = part) when the browser has them. Tests: `apps/studyapp-android/tests/lecturePlayer.test.ts` runs the real player.

**Lecture scripts**: `plan/lectures/L##-lecture.md`, one per lesson, optional. Front matter `id` (lesson ID), `title`, `minutes`
(~140 spoken words/min), `sources: [S001]`; `## part` sections of spoken prose, last part `## Recap`; no tables, code blocks,
bullet lists > 4, "see above/below". Imported into table `lectures(lesson_id, title, minutes, sources, parts JSON, retired)`;
`validate`/`import` report bad front matter, unknown lesson ID, file name vs id, code/tables/long lists, missing Recap.
`lessons.minutes` is imported from the lesson front matter.
**MP3 export**: `python -m apps.studyapp lecture-audio --topic <slug> [--lessons L01,L02] [--out <dir>] [--voice <name>] [--fallback-lesson]`
→ `<out>/<slug>/L01-<title-slug>.mp3` (default `topics/<slug>_collection/suite/audio/`, git-ignored). Offline: Windows System.Speech
voice chosen by the script's language (en/ru/he/ar from its letters; fails naming the language when no voice is installed) via PowerShell
to WAV, then `lameenc` (64 kbit/s MP3). Lessons without a script are skipped unless `--fallback-lesson`.
Note: the course package `schema_version` is now 5; the phone's `MAX_SCHEMA_VERSION` must be raised to 5 before publishing.

## 7a. Run button (`runner.py`)
- Languages: `cpp` (C++20), `c` (C17), `python`, `rust` (alias `rs`; edition 2024). Toolchain order:
  `STUDYAPP_CXX`/`STUDYAPP_CC` → g++/clang++ on PATH → MSVC (`cl` on PATH, else newest Visual Studio
  via vswhere, env captured once from `vcvars64.bat`). Python = the app's interpreter.
  Rust: `STUDYAPP_RUSTC` → `rustc` on PATH → `%CARGO_HOME%\bin` / `%USERPROFILE%\.cargo\bin` (rustup's
  folder, often not on PATH of processes started before the install). Compiled as one file, no Cargo
  or crates: `rustc --edition 2024 -C debuginfo=0 -C opt-level=0 main.rs -o prog.exe` (the MSVC target
  finds the Visual Studio linker itself). The language set lives in `runner.LANG_ALIASES`,
  `importer.LANGUAGES`, `__main__.CODE_BLOCK_RE`/`MAIN_RE`, `static/app.js` (`LANG_OF_CLASS`,
  `LANG_LABEL`, `linkDiagnostics`) and the phone's `localApi.ts` (`PHONE_RUN_LABEL`, `LANG_ALIASES`,
  `LANG_NAME`): change them together.
- Each run: fresh temp dir, compile timeout 60 s, run timeout 5 s (Python 20 s), output capped at 20 000 chars,
  max 2 concurrent runs; temp paths are stripped from compiler messages.
- Code questions (`language` set) get an editor (Tab indents, Esc+Tab leaves, Ctrl+Enter runs),
  optional `starter` code, stdin box and Run. On submission the code is run again server-side and
  the result stored in `answers.run_result` (shown in results and in `studyapp pending`).
- Lesson code blocks tagged `cpp`/`c`/`python`/`rust` get a "Try it" button (edit + run in place).
  There is no syntax highlighter (desktop or phone): code is plain monospace with line numbers.
- **Safety**: code runs as the local user. The server binds 127.0.0.1 and rejects requests whose
  Host is not 127.0.0.1/localhost (DNS rebinding) and unsafe/run requests whose Origin is foreign
  (other web pages). `serve --no-run` disables execution entirely.

## 8. Browser screens
1. **Welcome**: name field → *Start*; list of existing students → *Continue*.
2. **Dashboard**: plan day X / N, mastery %, coverage %, per-subtopic bars
   colored by level, "Due for repetition", pending-feedback count, big
   *Continue learning* button.
3. **Lesson reader**: one chunk at a time, Next, inline check questions.
4. **Question card**: prompt, input by type (radio / text / textarea), Hint,
   Submit; then feedback panel (or "awaiting tutor").
5. **Exam mode**: progress bar, no per-item feedback, Submit exam → results
   table by subtopic.
6. **Progress**: history per subtopic, sessions list, tutor notes.
7. **Line numbers** (`app.js` + `app.css`): source code shows line numbers everywhere —
   lesson blocks tagged with a language (`language-text/output/console` excluded), the
   reference solution and the student's code (`pre.out.src`) via CSS counters on the
   per-line `.ln` spans, and every code editor via a `.gutter` whose rows `lineGutter()`
   sizes to wrapped lines; the editor shows `Ln, Col`. Compiler/traceback references
   (`main.cpp(12)`, `main.cpp:12:5`, `--> main.rs:12:5`, `File "main.py", line 12`) become `a.lnref` links that
   select that line in the editor (or flash it in the shown code). Numbers are never part
   of `textContent`, so Try it / copy get the exact code.
8. **Right-to-left content** (Hebrew/Arabic courses): `rtl()` in `app.js` gives every text
   block (paragraphs, headings, lists, blockquotes, table cells, options) an explicit `dir`
   from its first strong letter; answer inputs get `dir="auto"`. Code stays LTR. Hebrew
   blockquotes (quoted Gemara/Rashi/Tosafot) use a book face. The UI chrome stays English.
   Authoring rule for non-English courses: keep the importer's markers in English —
   `## Check questions`, `## Questions`, `## Answer Key`, `- key:` names, mcq letters
   `A) … D)`, the schedule table header and day types, `True`/`False` keys.
9. **Read aloud** (`readAloud()` in `app.js`): every card with `.content` gets
   🔊 Listen / ⏸ Pause / ■ Stop + speed (0.75–1.5×, remembered). It reads headings,
   paragraphs, list items, table cells and answer options — never `pre`/code, editors or
   Run output; `[S###]` citations are dropped. Each sentence-sized piece gets a voice for
   its language (Hebrew → he-IL, preferring "Online (Natural)" voices; else English). If no
   voice exists for a language it shows a one-time hint (use Edge online voices or add a
   Windows speech voice). Speech stops on navigation. Uses the browser's speechSynthesis.

## 9. CLI for topic-teacher
```bash
python -m apps.studyapp import  --topic <slug>                    # build/refresh suite
python -m apps.studyapp serve   --topic <slug> [--port 8765] --open [--no-run]  # launches browser
python -m apps.studyapp status  --topic <slug> [--student <name>]  # sessions, levels, pending count
python -m apps.studyapp pending --topic <slug>                      # open answers to grade (id, question, key, response)
python -m apps.studyapp grade   --topic <slug> <answer_id> --score 0.5 --feedback "..."
python -m apps.studyapp note    --topic <slug> --student <name> [--subtopic ST04] --file note.md   # re-teach note shown in browser
python -m apps.studyapp export  --topic <slug> --student <name>    # re-mirror DB → student folder
python -m apps.studyapp publish    --topic <slug> --drive <StudySuite folder>    # course package for the phones
python -m apps.studyapp sync-drive --drive <StudySuite folder> [--topic <slug>]  # merge the phones' event files
```
**Drive sharing** (android-app skill §3, §4, §8; `drive.py`, `events.py`). `<StudySuite folder>` is a plain
local folder (with Google Drive for desktop: the mirrored Drive folder; no Google API code on the PC).
- `publish`: backup of the suite DB with every student table emptied (students, sessions, session_items,
  exam_attempts, answers, tutor_notes, hint_requests + any table with an FK to them), journal_mode=DELETE,
  VACUUM → `courses/<slug>/study.db`; `manifest.json` `{slug, title, version, plan_hash, published_at, sha256,
  schema_version}`; `courses/index.json` `[{slug, title, version}]`. Atomic writes (temp + rename). `version`
  increments only when the content fingerprint (schema + content rows, ignoring import timestamps) or title
  changed; otherwise nothing is rewritten. Title = teaching_plan heading (`launcher.plan_title`).
- `sync-drive`: for every published course with a local suite: reads `students/*/<slug>/events-*.jsonl`
  (truncated last line tolerated, invalid lines skipped and counted), dedupes by id, orders by (ts, device, seq),
  applies `teacher/<slug>/grades.jsonl`, then creates missing students (name from `students/<s>/profile.json`,
  start_date = first event day), inserts sessions (stored `finished` so the desktop never resumes a phone
  session; a clashing number gets MAX+1), answers (`answers.event_id` UNIQUE, migration 004), hints, exam
  attempts (answers of the exam linked), marks `lesson_done` lessons, then `mirror()` → answers.jsonl
  (`source: "drive"`, `event_id`) + progress. Idempotent: a re-run adds nothing. Remembers the folder in
  `suite/drive.json`.
- After a sync, `grade` of a phone answer appends a `grade` event `{answer_event_id, score, feedback}` to
  `teacher/<slug>/grades.jsonl`; `note` appends a `note` event `{note_id, subtopic, body_md}` to
  `teacher/<slug>/notes.jsonl` when the student has a Drive folder. The PC never writes into `students/`.
- Re-grades: changing the grade of an already logged answer sets `answers.mirrored = 2`; `mirror()` then appends a
  `regrade` record to answers.jsonl, which replaces the original in the metrics (progress-tracking skill §1).
- Grades from `grades.jsonl` obey the hint cap (max 0.5), also when they arrive together with the answer.

## 9a. The Study App for students (`hub.py`, `study.cmd`)
`study.cmd` (project root) finds Python, installs requirements once, then runs
`python -m apps.studyapp app` in a minimized window: ONE server (first free port from
8765; a running one is reused, so double-clicking again only opens the browser) for
every course. `/` is the start page (`static/hub.html`, `hub.js`): *Who is studying?*
(remembered + enrolled students; the last one is opened directly) → the student's
courses as cards (day, lessons, mastery, reviews due, last studied, Continue /
Remove from my list) and *Other courses* (Start course: imports first if `suite/`
is missing, enrolls via `ensure_student`). Each course's own app (`create_app`) is
mounted at `/c/<slug>/` (pages use relative URLs; in the hub, *All courses* links
back to `/`). *Close app* stops the server. API: `GET /api/hub/students`,
`GET /api/hub/courses?student=`, `POST /api/hub/open|forget {student, course}`,
`POST /api/hub/quit`; the same local-only Host/Origin checks as the course apps.
`--student/--topic` open a course directly; `--no-open`, `--no-run`.
"Remove from my list" records the course under `hidden` so an enrolled course
stays off the list until it is opened again.

The older console menu is still `python -m apps.studyapp start`: asks the name (default = last student), lists
*Your courses* with `day d/N · lessons x/y · mastery % · reviews due · last studied`
and *Other available courses* (every `topics/*_collection` with a suite or plan).
Enter continues the most recent course; a number starts/continues one (imports
it first if `suite/` is missing, enrolls via `ensure_student`); `r<n>` removes a
course from the list without touching progress. One server per course on ports
8765–8784; if the course is already served there the launcher only opens the
browser at `#/s/<student>`. `--last`, `--student/--topic`, `--no-open`, `--no-run`;
`study.cmd --shortcut` creates a desktop shortcut. `topics/launcher.json` holds
only names and course slugs — progress always comes from each course's DB.

## 10. Required tests (`pytest apps/studyapp/tests`)
`test_repetition_restudy.py` covers repetition modes/cap/snooze/unblocking, restudy (no key leaks, no progress change), lecture import/validate and MP3 text prep (speech mocked).
- Importer: sample plan → expected counts; malformed question reported; re-import keeps answers.
- Key hiding: `/next` and `/answer` (before submit) never contain `answer_key`/`grading_notes`; exam items hide feedback until submit.
- Grading: mcq/tf/short auto cases, hint cap, pending queue + `grade`.
- Self-teaching (`test_self_teaching.py`): off = unchanged; on = immediate self-grade, not in `pending`,
  hint cap, exam self-grading after submit, phone `self_grade` merged with grader `self`.
- Parity: answers recorded through the app produce the same `progress.json` as `tools/progress.py update` on the mirrored `answers.jsonl`.
- Session builder: repetitions before new material; struggling > 4 → no new lesson; resume continues at first todo.
- Start/continue: creating a student creates its folder; second start resumes.
- Run: code-question import (fences preserved), python run + stdin + exit codes, expected match
  only outside exams, run on submission, `--no-run`, local-only guard, C++ compile/errors/timeout
  (skipped when no toolchain).
- Launcher: course discovery (imported and plan-only), status line, remembered selection,
  import + enroll on first start, Enter continues the last course, running server reused.
- Drive (`test_drive.py`, phone simulator `tests/drive_sim.py`): publish (student tables empty, manifest,
  sha256, version bump only on content change, damaged package republished), event validation,
  merge/dedupe (two devices, duplicate lines, truncated/invalid lines), sync-drive idempotent (twice → same
  counts and files), progress after sync == `tools/progress.py update` on the mirrored answers.jsonl, grade
  round-trip (PC grade → grades.jsonl → merged score; grade from Drive applied by sync), note event written.
