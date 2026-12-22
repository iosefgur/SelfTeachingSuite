---
name: android-app
description: Architecture and rules for the Android version of the Study App (apps/studyapp-android) — Capacitor app reusing the web UI, TypeScript port of the session/grading/progress logic, offline-first local storage, and file-based sharing through an ordinary shared Google Drive folder (one-file course packages, students' progress exports in inbox/, teacher feedback files; no Google API), plus the desktop publish/sync-drive commands. Load before any work on the Android app or the Drive data layout.
---

# Android Study App

## 1. Goal and the one hard rule
Students study on Android phones; courses, progress and teacher feedback are **shared through one
ordinary Google Drive folder** owned by the teacher. The user has a Google Drive but **no Google
Cloud access**, so there is no OAuth, no Drive REST API and no Google sign-in: files move through
Drive's own apps — the phone's system file picker (the Google Drive app is a document provider)
and the share sheet ("Save to Drive"); on the PC, *Google Drive for desktop* or manual
upload/download. Phones work offline. Teacher guide: `apps/studyapp/DRIVE_SHARING.md`.

**Never share a writable database file through Drive.** Drive syncs whole files with no
locking: two phones writing the same `study.db` lose data or corrupt it. Instead:
- course content is published as **read-only** packages (one writer: the teacher's PC);
- every student device writes **only its own export files** (into `inbox/`), each holding the
  device's whole append-only event log;
- everything else (progress, dashboards, the teacher's view, feedback) is **computed** by the PC
  from the event logs. Each Drive file has exactly one writer.

## 2. Stack
| Part | Choice | Why |
|---|---|---|
| App shell | Capacitor (current stable) + TypeScript + Vite, in `apps/studyapp-android/` | reuses `apps/studyapp/static` (index.html, app.js, app.css) unchanged |
| UI | the desktop web UI; only its transport changes | one UI to maintain; RTL, line numbers, Try it come for free |
| Local storage | `@capacitor-community/sqlite` (fallback: sql.js) — content DB opened read-only + a local `state.db` | same schema as desktop (`apps/studyapp/migrations`) |
| Logic | TypeScript port of `sessions.py`, `grading.py`, `tools/progress.py` in `src/core/` | runs offline on the phone |
| Sharing | files: native document picker (`CourseFilesPlugin`, ACTION_OPEN_DOCUMENT) + `@capacitor/share` | no Google API; works with any document provider |
| Drive API (dormant) | Drive REST v3 behind `DriveStore` (`GoogleDriveStore`, `SyncDriver`) | kept for a future with Google Cloud (§6); not called |

UI reuse: `app.js` calls `api(path, opts)`. Add one hook in the desktop `app.js` —
`window.STUDYAPP_TRANSPORT` (if set, `api()` calls it instead of `fetch`) — and in the
Android build register `LocalApi`, which implements the same endpoints and JSON shapes as
`server.py` (`/api/meta`, `/api/students…`, `/api/sessions…`, `/api/questions…`,
`/api/exams…`, `/api/run…`). The desktop tests must still pass after the hook is added.

## 3. Drive folder layout (one shared folder; students Viewer on it, Editor on `inbox/`)
```
StudySuite/
  courses/<slug>.study.zip                   manifest.json + study.db, what the phone picks       teacher PC
  courses/index.json                         [{slug, title, version}]                             teacher PC
  courses/<slug>/manifest.json               {slug, title, version, plan_hash, published_at, sha256, schema_version}
  courses/<slug>/study.db                    content only: student tables emptied by `publish`
  inbox/**/<student>-<device8>-<date>.progress.zip   "Send my progress" exports                 that student
  students/<student>/profile.json            {name, slug, created_at}                             teacher PC (from inbox)
  students/<student>/<slug>/events-<device-id>.jsonl   the device's whole log                    teacher PC (from inbox)
  teacher/<slug>/grades.jsonl, notes.jsonl   grade / note events                                  teacher PC
  feedback/<student>/<slug>.feedback.zip     manifest.json + teacher/<slug>/{grades,notes}.jsonl of that student
                                             + students/<student>/<slug>/events-desktop.jsonl (v2: the PC's own study)   teacher PC
  students/<student>/<slug>/events-desktop.jsonl   copy of that member (never read back as a device log)       teacher PC
```
`device-id` = random UUID created on first launch. A student using two phones has two
event files; readers merge them. Progress zip = `manifest.json` (`kind: "study-progress"`) +
`students/<s>/profile.json` + `students/<s>/<course>/events-<device>.jsonl` per course.
Feedback zip manifest (v2): `{kind: "study-feedback", v: 2, course, student, generated_at, grades, notes,
desktop_events, desktop_start_date, content_sha256}` (`content_sha256` covers every member + the start date).
Phones accept v1 files (no desktop member) too. The device id `desktop` is reserved for the PC.
Privacy option: per-student `inbox/<s>/` and `feedback/<s>/` folders shared only with that student.

## 4. Event schema (the sync protocol — versioned, shared by phone and desktop)
One JSON object per line, UTF-8, never rewritten except by re-uploading the same local log:
```json
{"v":1, "id":"<uuid>", "ts":"2026-11-23T18:04:05Z", "device":"<device-id>", "seq":17,
 "type":"answer", "course":"cpp-for-c-programmers", "student":"ann-lee",
 "session":"<uuid>", "data":{ ...type-specific... }}
```
| type | data |
|---|---|
| `session_start` / `session_finish` | `{number, plan_day}` / `{summary}` |
| `answer` | exactly the `answers.jsonl` record fields of `tools/progress.py` (`subtopic, question_id, type, difficulty, score, answer, feedback, source, …`) — `score: null` while awaiting the teacher |
| `hint` | `{question_id}` |
| `lesson_done` | `{lesson}` |
| `exam_submit` | `{exam_id, answers:[question_id…], score}` |
| `run` | `{question_id, status, matches_expected}` (no code, no output) |
| `self_grade` | `{answer_event_id, score, feedback}` — self-teaching mode: the student graded an answer of **this device's** log (score 0/0.5/1, never null) |
Teacher files use the same envelope with `type: "grade"` (`{answer_event_id, score, feedback}`)
and `type: "note"` (`{note_id, subtopic, body_md}`), `device: "teacher"`, `student` = the student slug,
`session` = the answer's session or null.
Clarifications (still v=1, implemented in `apps/studyapp/events.py`): `session` may be null outside a
session; optional `answer` data keys the desktop uses: `lesson`, `hint_used`, `exam_id` (exam answers are
`answer` events with `exam_id`, followed by one `exam_submit`); readers skip invalid lines and an
unterminated last line, and ignore events whose `course`/`student` don't match the folder. Merge rule: union all files, dedupe by `id`, order by (`ts`, `device`,
`seq`); a `grade` overrides the `score` of the answer it references.
Additions, still v=1 (both sides, with tests, 2026-12-04):
- `self_grade` (student type, above): the PC applies the latest one per answer with grader `self`; a teacher
  grade is never overridden. Readers that predate it skip such lines as unknown (nothing else breaks).
- `answer` data may carry `grader` (`auto` | `teacher` | `self`): set in the PC's own export.
- **Desktop events** (`device: "desktop"`): the PC's own history of a student (`drive.desktop_events`):
  rows with `event_id IS NULL` (never rows merged from phones; lessons/hints the phone logs already report
  are left out). `session_start/finish`, `answer` (current score incl. teacher/self grade; pending = null;
  answers of unsubmitted exams left out), `hint`, `lesson_done`, `exam_submit`. Ids are uuid5 over
  course/student/kind/row id (re-running sync never makes new ids); `seq` follows (ts, kind, row); `ts` =
  the DB's local time in UTC. An answer event may be re-sent with a new score under the same id (graded on
  the PC meanwhile): readers update it. Phones never send them; the PC's inbox refuses device `desktop`. Changing the schema
means bumping `v` and updating **both** the TypeScript and the Python side in the same change.

## 5. Sharing flow (offline-first, file-based)
- The phone's local event log is authoritative (`device_events` in `state-<slug>`).
- **Add a course**: pick `<slug>.study.zip` (also manifest.json + study.db or a zip of course
  folders). Verify sha256, schema, SQLite, slug; a newer version (or a re-published same version)
  replaces the installed one, the same file is "up to date", an older one is refused; the student
  state DB is separate and kept. The picker asks for persistable read access; if granted, the uri
  is kept and **Check for course updates** re-reads it.
- **Send my progress**: zip of the whole log → share sheet → "Save to Drive" → `inbox`, or "Save a
  copy on this phone" (Documents/StudyApp). "Last sent" and the per-course count sent (`sent_counts`)
  drive the card reminder (events since the last send).
- **PC `sync-drive`**: ingest every zip under `inbox/` (+ `--inbox <dir>`, only `*.progress.zip`):
  any unsafe entry path rejects the whole zip; entry count/size limits; only profile.json and
  events files whose events match the path's student/course/device are kept; per device the
  longer log wins (an older export changes nothing, diverged logs → union). Then the normal merge,
  then `feedback/<s>/<slug>.feedback.zip`, rewritten only when its events changed.
- **Get teacher feedback**: pick the feedback zip. `grade` → the local answer whose `answers.event_id`
  is the referenced answer event (recorded when the answer event is written; older rows are
  back-filled by question + response): applied like the desktop `grade` (grader teacher, "New
  feedback from your tutor", progress recomputed); only the latest grade per answer. `note` → a
  tutor note (next in the running session, or at the next one). Applied ids go to `teacher_events`,
  so re-importing changes nothing. Feedback never enters the student's own event log.
  **PC progress (v2)**: if the file is for this phone's student (`manifest.student` = slug of the phone's
  name; otherwise refused with a message), `events-desktop.jsonl` is applied first (`src/app/desktopEvents.ts`):
  finished PC sessions (history, numbers kept unless taken), answers (`answers.event_id` = the desktop
  event id, so grades for PC answers work; mirrored, progress recomputed; a new score under a known id
  updates the row), hints, lessons done, exams (answers linked, score recomputed). Start date = the earlier
  of phone and PC. Applied ids go to `desktop_events` (id → local row + score signature): idempotent, and
  never written to `device_events`, so never sent back. Then grades and notes as above.
  In self-teaching mode the button reads **Get progress from the PC**.
- **Local-only courses** (`topics/<slug>_collection/.local-only`, `Topic.local_only`): `publish` refuses them
  (`--allow-local-only` only for local APK builds, used by `build-web.mjs`), `sync-drive` skips them, `ingest_export`
  drops their events (`logs.local_only`), `drive_for` returns None (no teacher events).
- **Self-teaching mode** (phone Settings, kv `self_teaching`; on unless it is `"0"`): open answers are self-graded on the phone
  (study-app skill §5); each self-grade is logged as `self_grade` (answer referenced by its event id) and
  reaches the PC with "Send my progress". Answers that came from the PC are self-graded on the PC.

## 6. Optional future: automatic sync with the Drive API (needs Google Cloud, not available now)
`GoogleDriveStore` (REST v3) and `SyncDriver` stay in the code, tested with fakes, but are not
called. Turning them on would need a Google Cloud project with the Drive API, an OAuth consent
screen (Testing, students as test users), Android + Web OAuth client IDs, and a scope decision:
`drive` (restricted; refresh tokens expire after 7 days in Testing) vs `drive.file` (students
pick the folder once). Phones would then upload their own `students/<s>/<slug>/events-<device>.jsonl`
directly instead of exporting into `inbox/` (still one writer per file). Don't start this without
the user's Google Cloud access. Client IDs are not secrets; keystores and passwords are: never commit them.

## 7. Run button on the phone
- **Python**: Pyodide (bundled with the app, works offline) behind the same `/api/run`
  shape (`status, stdout, stderr, exit_code, duration_ms, matches_expected`).
- **C / C++ / Rust**: no compiler on Android. Default: Run shows "Run C++ on the desktop app";
  optional setting for a teacher-hosted runner URL (opt-in, shown to the user, never a
  third-party service by default). Code is never uploaded to Drive.

Read aloud: Android WebView's `speechSynthesis` is unreliable — implement the same
Listen/Pause/Stop behaviour with a native text-to-speech plugin
(e.g. `@capacitor-community/text-to-speech`, Android TTS, Hebrew voice `he-IL`) behind the
same function the desktop `readAloud()` uses.

## 8. Desktop side (Python, `apps/studyapp`)
- `python -m apps.studyapp publish --topic <slug> --drive <StudySuite folder>`: copy the
  suite DB with student tables emptied, write `manifest.json` (version + sha256) and update
  `courses/index.json`, plus `courses/<slug>.study.zip` (rewritten only when the package changed).
  With *Google Drive for desktop*, `<StudySuite folder>` is just the locally mirrored path — no API
  code needed on the PC.
- `python -m apps.studyapp sync-drive --drive <folder> [--topic <slug>] [--inbox <dir>]`: import the
  progress zips (`inbox/**`, `--inbox` dirs), then merge all event
  files into the topic DB / `students/<name>/answers.jsonl` (dedupe by event id) so
  `status`, `pending`, `grade`, `note` work; `grade`/`note` also append to `teacher/<slug>/*.jsonl`,
  and the next `sync-drive` writes `feedback/<student>/<slug>.feedback.zip` (v2: plus every student's
  desktop history as `events-desktop.jsonl`, also for students without a phone; rewritten only when the
  content changed). `grade` of a desktop answer appends a grade referencing its desktop event id.
- Add tests to `apps/studyapp/tests` for publish, merge/dedupe, grade round-trip.

## 9. Known limitation to tell the user
The course package contains answer keys (the phone grades offline). Fine for self-study;
a determined student could read keys from the APK's data. Exams that must be secret need
the hosted-server option instead.

## 10. Tests and build
- `npm test` (vitest): grading, session builder, merge/dedupe, **parity** — a Python script
  (`tests/make_golden.py`) runs `sessions.py`/`grading.py`/`tools/progress.py` on fixture
  courses and event logs and writes golden JSON; the TypeScript port must match it exactly.
- `DriveStore` has a `LocalFolderStore` implementation used by tests and two simulated
  devices (concurrent answers → no lost events).
- Build: `npm run build && npx cap sync android && cd android && gradlew assembleDebug`
- After every APK build, run `npm run apk:copy` (copies it to `android_install/study-debug.apk`) and update the date and course list in `android_install/INSTALL.md`.
  → `android/app/build/outputs/apk/debug/app-debug.apk`; install with `adb install -r`.
- `pytest apps/studyapp/tests` must still pass.
- `npm run build:dev` bundles published course packages into the APK. It runs
  `publish --drive apps/studyapp-android/build/drive`, so the real Drive folder is not touched.
  Pick the courses with `STUDYAPP_BUNDLE=a,b`.
- LocalApi parity: `tests/make_api_golden.py` records real `server.py` exchanges (TestClient), and
  `localApi.test.ts` replays them. Regenerate it when `server.py`, `sessions.py` or the UI's calls
  change.

## 11. As built (phase B: offline)
- Pages: `www/index.html` is the phone start screen (`src/ui/hub.ts`). `www/course.html` is
  generated from the desktop `static/index.html`, with `assets/studyapp.js` loaded before
  `static/app.js`.
- `app.js` hooks:
  - `window.STUDYAPP_TRANSPORT(path, init)`: returns the data, or throws `Error(detail)`.
  - `window.STUDYAPP_TTS`: the speechSynthesis subset, plus `Utterance` and `missingVoice(lang)`.
- The engine is synchronous, so SQLite is reached through in-memory stores:
  - content: the package is read once (`loadContent`);
  - state: `SqlStateStore` queues SQL, and `CourseRuntime.request` flushes it before it answers.
- Packages are installed at `files/courses/<slug>/<version>-<sha8>/study.db` and opened as
  read-only "NC" connections. State is in `state-<slug>SQLite.db`, and settings in `studyappSQLite.db`.
- `GoogleDriveStore` (REST v3) and `SyncDriver` exist and are tested with fakes, but nothing calls
  them (see §6).
- Run on the phone always returns `unavailable`. Pyodide is not bundled yet. `/api/run/info` lists
  cpp, c, python and rust (`PHONE_RUN_LABEL`), so code questions in every language show their
  editor and starter; there is no syntax highlighter (same as the desktop).

## 12. As built (phase C: file-based Drive sharing)
- Desktop (`drive.py`): `write_course_zip` (in `publish`), `read_export` / `ingest_export` /
  `ingest_inbox`, `write_feedback` (end of `sync_course`); CLI `sync-drive --inbox DIR` (repeatable).
  `events.parse_jsonl` reads bytes/text. Tests: `tests/test_drive_files.py`.
- Phone: `src/app/progressExport.ts` (zip name/contents, `unsentCount`), `src/app/feedback.ts`
  (`parseFeedbackFiles`, `applyTeacherEvents`, `backfillAnswerEvents`), `packages.upgradeDecision`,
  `CourseRuntime.applyTeacher` / `eventCount`, `SqlStateStore.setAnswerEvent` / `answerIdForEvent` /
  `teacher_events`; `src/platform/courseFiles.ts` + `android/.../CourseFilesPlugin.java` (native picker,
  `takePersistableUriPermission`, re-read by uri), registered in `MainActivity`.
- Start screen: course cards (+ unsent reminder, "new feedback"), **Add a course** (+ Check for course
  updates), **Send my progress** (Last sent), **Get teacher feedback**. Settings: How sharing works.
- Tests: `tests/feedback.test.ts`, incl. a real round trip through `tests/roundtrip_teacher.py`
  (phone events → export zip → `sync-drive --inbox` → `grade` → feedback zip → applied on the phone).
- Emulator check (no Google account): Downloads stood in for Drive; the Downloads provider granted
  persistable access. Not verified: the real Google Drive provider (persistable access, "Save to Drive").

## 13. As built (2026-12-04: PC progress on the phone, self-teaching mode)
- Desktop (`drive.py`): `desktop_events`, `desktop_event_id`, `to_utc` (`LOCAL_TZ` pins the zone in goldens),
  `write_feedback(lay, slug, desktop)` (manifest v2), `sync_course` exports every student of the topic DB;
  `_merge_device_file` refuses device `desktop`; `events.phone_files` / `read_student` skip `events-desktop.jsonl`;
  `_apply_self_grade`. Tests: `tests/test_drive_desktop.py`, `tests/test_self_teaching.py`.
- Phone: `src/app/desktopEvents.ts` (`applyDesktopEvents`, `utcToLocal`), `CourseRuntime.applyDesktop`,
  `SqlStateStore.desktop_events` / `updateStudent`, `parseFeedbackFiles` → `desktop`, `desktopStart`;
  `platform/library.importFeedback` applies PC history only for the phone's own student. Self-teaching:
  `StudyEngine.selfGrade`, `LocalApi` `/settings` + `/self-grade`, `engineEventSink` maps answer id → event id,
  Settings toggle (`library.selfTeaching`), wording in `src/ui/labels.ts`.
- Parity: `golden/desktop_sync.json` (a PC scenario exported → the phone reproduces the PC's progress and
  mirror), `sessions.json` scenario `self_teaching`, `api.json` self-teaching flow. Tests:
  `tests/desktopSync.test.ts` (incl. a round trip through the real `sync-drive`), `tests/selfTeaching.test.ts`.

## 14. As built (2026-12-22: repetition control, Restudy, lectures; package schema 5)
- `MAX_SCHEMA_VERSION = 5` (`src/app/sqlStore.ts`). `loadContent` reads `lessons.minutes` and the `lectures` table when
  present; schema 4 packages still load (minutes null, no lectures: Restudy falls back to the lesson text).
- Session builder (`core/sessions.ts`, port of `sessions.py`): `repetitionSettings`, `lightIntervalDays`, `dueForMode`,
  `questionsFor`, engine `effectiveDue` / `snoozeSubtopic` / `unsnoozeSubtopic` / `snoozeList`; session cap, light mode,
  `off` (no repetitions, no in-session remedial insertion), `block_new_when_struggling`.
- `LocalApi`: `PUT /settings` (any subset, returns all settings), `POST /snooze`, `DELETE /snooze/{id}`, `GET /restudy/lessons`,
  `/restudy/lessons/{id}`, `/restudy/lessons/{id}/lecture`; dashboard `repetition` + effective `due`; `repetition_intro` carries
  `can_snooze` / `snooze_days`. Text logic: `src/app/lectures.ts` (`restudyMd`, `spokenText`, `lessonProseParts`).
- **Per device, not on Drive**: repetition settings live in the phone's `students.profile`, snoozes in the state table
  `repetition_snooze`. Neither is in an event, an export zip or a feedback file, so event schema v1 is unchanged and the
  PC's settings/snoozes and the phone's are independent (progress and answers still sync as before).
- Lecture player = the desktop `createPlayer` over `window.STUDYAPP_TTS`. `platform/tts.ts` makes `speak()` wait for the
  last native `stop()` (cancel + speak on every jump / part change / speed change), so a late stop never cuts the new
  piece; pieces are sentence-sized (< 220 chars), so Android's per-utterance limit is never hit. Pause = stop, resume = the
  piece again from its start. Not verified on a device: playback with the screen off.
- Tests: `sessions.json` scenario `repetition_control` (modes, cap, snooze, unsnooze, block-new; steps `settings`, `snooze`,
  `unsnooze`, `due`, `max_struggling`), `api.json` restudy/settings/snooze exchanges (422 bodies are only status-checked:
  pydantic's detail differs), `restudy.json` (`tests/restudy.test.ts`), `tests/lecturePlayer.test.ts` (the real `createPlayer`
  from app.js on the `tts.ts` adapter with a mocked plugin), `tests/sqlStore.test.ts` (v4 + v5 packages, persistence).
  The fixture course gets one lecture script (L01) from `make_golden.LECTURE_L01`.

## 15. Listening while driving (2026-12-22)
- Screen on: MainActivity exposes `window.StudyKeepAwake.set(bool)` (FLAG_KEEP_SCREEN_ON); `ui/course.ts` wraps it as `window.STUDYAPP_KEEP_AWAKE` {acquire, release}, which app.js `wake()` prefers over `navigator.wakeLock`. Released on pause/stop/leave (label() -> unwake) and on pagehide.
- Auto-continue: native TTS speak() is not subject to WebView autoplay rules; the chain (last piece -> onend -> announce "Next: ..." -> hash change -> autoplay) only uses tts.ts speak/onend, so no gesture is needed while the app is in the foreground.
- Media/headset/car buttons: LIMITATION. `navigator.mediaSession` in the WebView only gets buttons when the WebView plays an audio/video element; native TTS does not, so buttons do nothing. A real fix needs a native MediaSession plus foreground service (FOREGROUND_SERVICE_MEDIA_PLAYBACK); not built.
- Screen off/background: LIMITATION (not verified on a device). Google TTS speaks in its own process, but the next piece is started from WebView JS, which Android may throttle or freeze in the background, so speech can stop after the current sentence. Hence the screen-on design; no foreground service.
