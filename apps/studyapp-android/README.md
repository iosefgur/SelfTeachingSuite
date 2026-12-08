# Study App for Android

An installable Capacitor app (`org.selfteaching.study`, name "Study") that runs the desktop
Study App's web UI on the phone, offline. Design: `.claude/skills/android-app/SKILL.md`.

- **UI**: `apps/studyapp/static/app.js|app.css|index.html` are copied into the APK at build
  time (`scripts/build-web.mjs`, no fork). `app.js` has two small hooks. `window.STUDYAPP_TRANSPORT`:
  if set, `api()` calls it instead of `fetch`. `window.STUDYAPP_TTS` is the read-aloud adapter.
  The desktop behaves exactly as before when they are not set.
- **API on the phone**: `src/app/localApi.ts` answers the `server.py` endpoints with the same JSON
  over `StudyEngine`. Every action goes to this device's event log (events v1).
- **Storage** (`@capacitor-community/sqlite`):
  - Course packages (`study.db`) are installed under `files/courses/<slug>/<version>-<sha8>/` and
    opened read-only.
  - Student state is in `state-<slug>`: the desktop's student tables plus the mirror,
    lessons_completed and `device_events`.
  - Settings and the course list are in `studyapp`.
- **Sharing through Google Drive, as files** (no Google sign-in or API): courses come as
  `<course>.study.zip` from the class folder, progress goes back as one `.progress.zip` through the share
  sheet ("Save to Drive" → `inbox`), and teacher grades/notes — and the progress made in the PC Study
  App — come as `<course>.feedback.zip`.
  Teacher guide: `apps/studyapp/DRIVE_SHARING.md`. The Drive REST code (`GoogleDriveStore`) stays dormant:
  it would need a Google Cloud project.

## Build and install
```bash
cd apps/studyapp-android
npm install
npm run build          # www/: phone bundle + desktop UI, no bundled courses
npm run build:dev      # the same + the courses bundled for development (see below)
npx cap sync android
cd android && gradlew.bat assembleDebug     # JAVA_HOME = JDK 21
# → android/app/build/outputs/apk/debug/app-debug.apk (~14 MB with 3 courses)
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```
`android/local.properties` (`sdk.dir=…`) is per machine and git-ignored. Capacitor 8 compiles
against API 36. Gradle installs platform 36 and build-tools 35 the first time if they are missing.

**Bundled courses (development)**: `build:dev` (or `node scripts/build-web.mjs --bundle`) runs
`python -m apps.studyapp publish --topic <slug> --drive build/drive` for each course and copies the
package into `www/bundled/`. The default courses are `cpp-for-c-programmers`, `coding-interview`
and `claude-code-advanced`, plus local-only courses such as `bava-kamma` when present. Choose others with `STUDYAPP_BUNDLE=a,b`. The app installs the bundled packages
on first launch, and a newer bundled version later replaces an older one.

**Pinned versions** (exact, in `package.json`): Capacitor 8.6.2, sqlite 8.1.1, text-to-speech 8.0.2,
filesystem 8.1.5, share 8.0.3, Vite 8.3.8, marked 18.2.1, fflate 0.8.3.

## On the phone
- **Start screen** (`src/ui/hub.ts`):
  - The student's name, which is kept on the phone.
  - The installed courses with their progress (day, lessons, mastery, reviews, a session in progress,
    answers waiting for the teacher, new teacher feedback; in self-teaching mode: answers to grade yourself).
    If there are updates not sent yet, the card
    says how many, with a link to Send my progress.
  - **Add a course**: the system file picker (native `CourseFiles` plugin, ACTION_OPEN_DOCUMENT), where
    the Google Drive app appears as a source. It accepts `<course>.study.zip`, manifest.json + study.db, or
    a .zip of course folders. Before installing, the app checks the sha256, the schema version, that the
    file is really SQLite, and the slug. A newer version of an installed course replaces it and keeps the
    student's state; an older one is refused. The app asks for lasting read access to the file; when the
    provider grants it, **Check for course updates** re-reads the file later.
  - **Send my progress**: one zip, `<student>-<device first 8>-<YYYY-MM-DD>.progress.zip`, with
    `manifest.json`, `students/<student>/profile.json` and `students/<student>/<course>/events-<device>.jsonl`
    (the device's whole log). It opens the share sheet, and the text tells the student to choose
    "Save to Drive" → the class folder → `inbox`. "Save a copy on this phone" writes it to
    `Documents/StudyApp/`. The card shows "Last sent: <time>".
  - **Get teacher feedback**: pick `<course>.feedback.zip`. Grades are applied to the answers they refer to
    (the app remembers which event each answer was sent as) and appear as "New feedback from your
    tutor"; progress is recomputed. Notes become tutor notes, shown next in the running session or at the
    next one. **It also brings the progress made on the PC** (feedback v2, `events-desktop.jsonl`): PC
    sessions (as history), answers, lessons done and exams are added, so the dashboard, mastery, due
    repetitions and exam results show one progress. Only for this phone's student (same name as on the PC).
    Importing the same file again changes nothing, and none of it is sent back to the PC. In self-teaching
    mode the button is called **Get progress from the PC**.
- **Course** (`course.html?c=<course>#/s/<student>`): the desktop UI. "All courses" goes back.
- **Settings**: student, **"I'm teaching myself"** (self-teaching mode, on by default: open answers are graded by the
  student right after the model answer — Got it / Partly / Missed — and count at once; sent to the PC as
  `self_grade` events), device id (a random UUID made on first launch), last sent, "How sharing works", About.
- **Read aloud** (`src/platform/tts.ts`) uses Android TTS with the desktop's Listen/Pause/Stop.
  Hebrew uses `he-IL`. Pause stops the current sentence, and Resume says it again.
- **Run / Try it**: there is no compiler on the phone.
  - `/api/run/info` lists C, C++ and Python, so code blocks stay editable.
  - Run returns `status: "unavailable"` ("… use Run in the desktop Study App").
  - For a question, Run logs a `run` event without the code.
  - Pyodide (Python Run) is **not bundled yet**.

## Source layout
| Path | What |
|---|---|
| `src/core/` | Platform-independent port of the desktop logic (below) |
| `src/app/localApi.ts` | The `server.py` endpoints: routing, errors, `*_html`, public_question/revealed, dashboard, history, exam results, run |
| `src/app/markdown.ts` | `marked`, configured like Python-Markdown (tables, fenced code → `class="language-…"`, no autolinks) |
| `src/app/sqlStore.ts` | `SqlDriver` interface; `loadContent` (package → MemoryContentStore); `SqlStateStore` (in memory + queued SQL, `flush()` per request); the state schema |
| `src/app/courseRuntime.ts` | One open course: engine + LocalApi + DeviceLogs, and it restores the open session's uuid after a restart. Requests are serialised and flushed before they answer |
| `src/app/packages.ts` | Finds packages in picked files or zips, and `verifyPackage` |
| `src/app/progressExport.ts` | Send my progress: the zip's name and contents, the unsent counter |
| `src/app/feedback.ts` | Get teacher feedback: read `.feedback.zip` (v1/v2), apply grades and notes once (`teacher_events`), back-fill answer event ids |
| `src/app/desktopEvents.ts` | The PC's study history from the feedback file (`events-desktop.jsonl`) applied once (`desktop_events`), never into the phone's own log |
| `src/ui/labels.ts` | Start-screen wording that depends on self-teaching mode |
| `src/app/syncDriver.ts` | `SyncDriver.syncNow()` over any `DriveStore`: course updates, profile, event upload and download. **Dormant** (needs the Drive API) |
| `src/app/googleDriveStore.ts` | `GoogleDriveStore`: Drive REST v3 list/read/write/stat by path under the shared folder id. **Dormant**: needs a Google Cloud project and OAuth |
| `src/platform/` | Capacitor-only: SQLite driver (plugin + read-only "NC" package connections), course library and settings, exporter (share sheet / Documents), `courseFiles.ts` (native picker), TTS adapter |
| `android/app/src/main/java/org/selfteaching/study/CourseFilesPlugin.java` | Native picker: ACTION_OPEN_DOCUMENT, `takePersistableUriPermission`, read by uri |
| `src/ui/` | Start screen, course-page hooks, `index.html`, `phone.css` |
| `scripts/build-web.mjs` | Assembles `www/` after `vite build` |

## Core (`src/core/`)
| File | What it is |
|---|---|
| `progress.ts` | Exact port of `tools/progress.py`: `compute` (recent accuracy, levels, repetitions_required, next_review, due, summary), `dueList`. `today` and `updated` are parameters. |
| `grading.ts` | Port of `apps/studyapp/grading.py` (mcq / true-false / short via `accept`, hint cap 0.5, feedback text) plus `gradeResponse`, which is the auto branch of `progress_bridge.grade_answer`. |
| `sessions.ts` | `StudyEngine`: a port of `sessions.py` and the DB half of `progress_bridge.py`. It covers plan day, tutor notes, repetitions (`pick_questions`), lesson chunks and checks, quiz / review / final, remedial insertion, resume, exams, finish, teacher grade and the answers mirror. It runs over `ContentStore` / `StateStore`, and an optional `onEvent` hook feeds the event log. |
| `events.ts` | Event schema v1 (skill §4), the same as `apps/studyapp/events.py`. It covers validation, the JSONL reader (skips invalid lines and a truncated last line), merge / dedupe / order, the latest teacher grade winning, `readStudent` / `readTeacher`, `answerRecords` (progress input, built the way the desktop `sync-drive` builds it), `DeviceLog` (the device's own log) and `engineEventSink`. |
| `store.ts` | The `ContentStore`, `StateStore` and `DriveStore` interfaces, with in-memory versions: `MemoryContentStore`, `MemoryStateStore` and `MemoryDriveStore`. |
| `localFolderStore.ts` | `LocalFolderStore`, a `DriveStore` over a plain folder (Node `fs`, atomic writes). It is kept out of `store.ts` so the core stays browser-safe. |
| `sync.ts` | Sync (skill §5). It uploads the device's own `events-<device>.jsonl`, downloads only changed files (other devices of the student plus teacher grades and notes), then merges. It also handles course package updates: the version check, the sha256 check, the `schema_version` guard and the installer hook. |
| `py.ts` | Python-semantics helpers: `round()` with ties to even, `str.strip/split/isspace`, `\w`/`\s`, `slugify`, and date arithmetic. |

## Tests
```bash
cd apps/studyapp-android
npm install
npm test            # vitest
npm run typecheck   # tsc --noEmit
```
The golden files in `tests/golden/` come from the **real** Python code. Regenerate them
whenever `tools/progress.py`, `grading.py`, `sessions.py`, `progress_bridge.py`,
`events.py`, `drive.py` or the fixture course changes:
```bash
python apps/studyapp-android/tests/make_golden.py      # from the project root
python apps/studyapp-android/tests/make_api_golden.py  # LocalApi goldens (api.json)
```
- `progress.json`: 46 answer histories. They cover no answers, hints (0.5), missing
  difficulty, unknown subtopics, equal timestamps, the 10-answer window, the mastery
  threshold, intervals around `today` and 30 seeded random histories.
- `grading.json`: every fixture question plus synthetic ones, each × 36 responses × hint
  on/off. It also covers normalize, tf_value, key_letter, slugify and round.
- `sessions.json`: 6 scenarios on the fixture course (`apps/studyapp/tests/fixtures/plan`),
  recorded as atomic steps (start, complete, answer, hint, exam, finish, note, grade, …).
  The TypeScript engine replays each step. Every output and every following "next item" must
  match exactly, including item seq values, scores, feedback, progress and the
  `answers.jsonl` mirror.
- `drive_sim.json` + `drive_sim/`: the desktop phone simulator (`tests/drive_sim.py`) with a
  teacher grade, a note, a duplicated line, an invalid line and a truncated line. The TypeScript
  reader must match `events.read_student` / `read_teacher`. Progress from the merged events must
  equal the desktop's progress after `sync-drive`.
- A cross-check writes events from the TypeScript engine and reads them back with the Python
  `apps.studyapp.events.read_jsonl`. It needs `python` on PATH and is skipped otherwise.
- Sync: two simulated devices on `MemoryDriveStore` and on `LocalFolderStore`. Checks: no lost
  events, idempotent re-sync, teacher grade and note round-trip, and course package updates.
- `api.json` (`tests/make_api_golden.py`): 162 real HTTP exchanges with `server.py`, recorded
  through the FastAPI TestClient on the fixture course. They cover meta, students, dashboard,
  sessions, chunks, questions, hints, exams, finish, history, results and the 400/404 errors.
  `localApi.test.ts` replays them on `LocalApi`, which must return the same status and JSON.
  `*_html` fields are compared by their visible text and their `language-…` code classes, because
  Python-Markdown and `marked` differ in whitespace.
- `sqlStore.test.ts`: the phone's SQL on `node:sqlite`. It persists state, reopens mid-session
  (the same dashboard, next item, session uuid and seq) and checks the stored JSONL is valid.
- `app.test.ts`: package import (loose files and zips), verification failures, `SyncDriver` on
  `MemoryDriveStore`, and the REST calls `GoogleDriveStore` makes, run against a fake fetch.
- `desktopSync.test.ts`: PC history applied = the PC's own progress and mirror (golden `desktop_sync.json`),
  idempotent, not in the own log, merged with phone study, earlier start date, later PC grades, v1/v2 files,
  another student refused; round trip phone + PC → `sync-drive` → feedback zip → phone (same progress).
- `selfTeaching.test.ts`: off = unchanged; on = model answer + immediate self-grade, `self_grade` event, hint cap,
  exam self-grading, PC answers not self-graded on the phone, start-screen wording, round trip to the PC.
- `feedback.test.ts`: answer event ids, grade + note applied once (also after a restart), skipped grades,
  back-fill, the progress zip name/contents, the unsent counter, course upgrades keeping state, and a
  **round trip through the real desktop** (`tests/roundtrip_teacher.py`: export zip → `sync-drive --inbox`
  → `grade` → feedback zip → applied on the phone; skipped without `python`).

## Known differences from Python (by design or unavoidable)
- The engine leaves rendering to `LocalApi` (`marked`). Its HTML can differ from
  Python-Markdown's in whitespace and small details. Lesson chunks are stored as HTML in the
  package, so they are identical.
- Code is never run on the phone, so `run_result` is always `null`. `finish` has no `file`
  key (no session file).
- Progress takes its subtopic list from `ContentStore.planSubtopics()`. On the phone that is
  the non-retired `subtopics` rows ordered by `ord`. Python reads `plan/subtopics.json`. The two
  are the same for an imported course.
- `progress.subtopics` is a JS object. A subtopic id that looks like an integer (e.g. `"7"`)
  would be moved to the front by JS key ordering. Real ids (`ST01`) are not affected.
- Pending answers (`score: null`) never reach `compute`. Python's `compute` would crash on them,
  and `answers.jsonl` only ever holds scored answers.
- Teacher grades from `grades.jsonl` override score and feedback verbatim, with no hint cap.
  This matches `events.apply_grades`. Only the desktop's `grade` CLI applies the cap.
- SQLite tie-breaking (rowid order) is copied with stable sorts over rows kept in rowid order.
  The golden runs confirm it for the fixture.
- Python sees a JSON `1.0` as a float and rejects it as an event `seq`. JavaScript cannot tell
  `1.0` from `1`.
- `profile` and `start_snapshot` are stored with `JSON.stringify`. The text has different
  spacing from Python's `json.dumps`, but the parsed values are equal.

## Smoke test on the emulator
The `Medium_Phone_API_37.0` AVD was booted headless, and the app was driven through WebView
DevTools (`adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>`) and `adb shell input`.

Phase B: name, the 3 bundled courses installing, a lesson chunk with "Try it", answering, restart and
resume with the same session uuid, Finish, Export.

Phase C (file sharing; the emulator has no Google account, so Downloads stood in for Drive):
- `demo-graph-basics.study.zip` pushed to Downloads → **Add a course** in the system picker → "Added".
  The Downloads provider granted lasting access; **Check for course updates** re-read the file ("up to date").
- An open question answered → the card said "5 new updates your teacher hasn't received yet".
- **Send my progress** opened the share sheet with `ann-lee-c3cb79d6-2026-11-23.progress.zip` and Drive as
  a target; cancelled ("Not sent."), then **Save a copy on this phone** → Documents/StudyApp, "Last sent" set,
  reminders gone.
- PC: `sync-drive --inbox <Downloads>` imported it, `grade` + `note`, `sync-drive` wrote
  `feedback/ann-lee/demo-graph-basics.feedback.zip`.
- **Get teacher feedback** → "1 grade(s) and 1 note(s) from your teacher added"; again → "you already have
  this feedback". The course page showed the grade and feedback, and Resume session showed the note.

Not checked on a real phone: picking from the Google Drive app, whether Drive grants lasting access,
and "Save to Drive" into a shared folder.

## What's next
1. Try the flow on a real phone with the Google Drive app (picker, lasting access, Save to Drive).
2. **Pyodide** for Python Run, bundled with the app (it adds about 10–20 MB to the APK).
3. **Release build**: a signing keystore kept out of the repo, an app icon, and no dev bundle.
4. Automatic Drive sync (`GoogleDriveStore` + `SyncDriver`) only if a Google Cloud project becomes available (skill §6).
