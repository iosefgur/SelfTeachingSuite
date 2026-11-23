# Project: Research & Self-Teaching Suite

Agent-driven pipeline that turns any topic into a personal course:
**research → curriculum → adaptive teaching → measured progress.** Agents cooperate
through files on disk (never hidden memory), so every step is inspectable and resumable.
Current state, decisions and open bugs: `docs/progress.md`.

| Agent | Role | Writes to |
|---|---|---|
| `topic-researcher` | Collects and summarizes books (`library/`) and web sources | `topics/<t>_collection/sources/`, `index.md` |
| `topic-analyst` | Designs the 7–30 day plan, lessons and exams; asks the researcher for gaps | `plan/`, `research_requests.md` |
| `topic-study-programmer` | Browser Study App: import, serve, auto-grade, track progress | `apps/studyapp/`, `<t>_collection/suite/` |
| `topic-teacher` | Teaches a student (app or chat mode), grades, schedules repetitions | `<t>_collection/students/<student>/` |
| `topic-android-programmer` | Android app (Capacitor, offline) + file-based sharing via a shared Google Drive folder (no Google API) | `apps/studyapp-android/`, `apps/studyapp/` (publish/sync only) |

Skills in `.claude/skills/` hold the formats and rules: `source-research`,
`curriculum-design`, `adaptive-teaching`, `progress-tracking` (`tools/progress.py`),
`study-app` (architecture, schema, API, screens, CLI, tests), `android-app`
(Drive folder layout, event-log protocol, sharing flow, build).

## Folder layout (canonical — do not invent other locations)
```
library/                      # user-supplied books (read-only for agents)
apps/studyapp/                # desktop Study App (Python/FastAPI/SQLite + vanilla JS UI)
apps/studyapp-android/        # Android app (Capacitor/TypeScript; reuses the web UI)
tools/progress.py             # the single implementation of progress metrics
study.cmd                     # students: double-click → browser start page → course
docs/progress.md              # project status / handover notes
topics/
  launcher.json               # each student's selected courses (no progress data)
  <slug>_collection/          # slug: lowercase-hyphenated
    index.md, research_requests.md
    sources/S###-<slug>.md    # one summary per source
    plan/subtopics.json (ST##), teaching_plan.md, lessons/L##-<slug>.md,
         exams/{Q-L##, W#-review, final}.md
    suite/study.db, import_report.md, drive.json
    students/<name>/profile.md, answers.jsonl (append-only), progress.json (derived),
                    progress_report.md, sessions/YYYY-MM-DD-sNN.md
```

## Workflow (the main session orchestrates; subagents hand off through files)
1. **Research** → `topic-researcher` (books in `library/` first; then web).
2. **Plan** "Build an N-day course" (7–30) → `topic-analyst`; fulfil `research_requests.md`
   with the researcher; max 3 rounds. Proven pipeline: researcher (+1 gap round) → analyst
   design (subtopics.json, teaching_plan.md, lesson_specs.md) → parallel lesson writers →
   exam writer → `validate --run-code` → `import`.
3. **Build/refresh the suite** → `python -m apps.studyapp import --topic <slug>`; problems in
   `suite/import_report.md` go back to the analyst.
4. **Teach** — app mode (default): students run `study.cmd`; the teacher grades open answers
   (`pending` / `grade`), posts notes (`note`), checks `status`. Chat mode: run
   `claude --agent topic-teacher` as the main session (needs a live conversation).
5. **Remediate** subtopics still `struggling` after 2+ sessions → analyst writes remedial material.

## Commands (project root; `pip install -r apps/studyapp/requirements.txt`)
```bash
study.cmd [--shortcut | --student <name> --topic <slug>]          # all courses (= python -m apps.studyapp app)
python -m apps.studyapp import   --topic <slug>                     # plan/ → suite/study.db
python -m apps.studyapp validate --topic <slug> [--files ...] [--run-code]
python -m apps.studyapp serve    --topic <slug> --open [--no-run]   # one course, http://127.0.0.1:8765/
python -m apps.studyapp status | pending | grade | note | export --topic <slug> ...
python -m apps.studyapp publish    --topic <slug> --drive <folder>  # courses/<slug>.study.zip for phones
python -m apps.studyapp sync-drive --drive <folder> [--inbox <dir>] # import progress, write feedback/
python tools/progress.py log|update|due|lesson-done <student_dir> ...
pytest apps/studyapp/tests                                          # must pass after any app change
cd apps/studyapp-android && npm test                                # phone core + parity tests
cd apps/studyapp-android && npm run build:dev && npx cap sync android && android\gradlew.bat assembleDebug
```
Teacher guide for phone sharing: `apps/studyapp/DRIVE_SHARING.md`.

## Authoring formats the importer depends on (also for non-English courses)
Keep in English: `## Check questions`, `## Questions`, `## Answer Key`, `- key:` field names,
mcq options on one line `A) … B) … C) … D)`, the schedule header
`| Day | Type | Lessons | Subtopics | Exam |` with day types new/review/buffer/exam,
and `True`/`False` keys. Code questions: `language`, `starter`, `expected`, `solution`
(complete program; `expected` deterministic; verified by `validate --run-code`).

## Critical rules (DO NOT VIOLATE)
1. **Cite everything** (`[S004]`); no source → `[unsourced]` + research request, never tested.
2. **Copyright:** summaries in our own words, quotes ≤ 2 sentences, never whole chapters;
   never copy a book's problem statements or solutions. Public-domain texts may be quoted.
3. **Every answer is logged** (`tools/progress.py log` or the app's `record_answer()`)
   before moving on; `progress.json` is derived — never hand-edit.
4. **Repetition driven by correctness:** `repetitions_required = ceil(5 × (1 − recent_accuracy))`,
   0 when mastered; due repetitions come before new material.
5. **Answer keys stay hidden** until the student has answered (or submitted the exam).
6. **One folder per student**; never mix logs between students or topics.
7. **Stable IDs** (`ST##`, `L##`, `L##-Q#`, `W1-Q#`, `F-Q#`, `S###`): add, never renumber.
8. Markdown/JSON, UTF-8, human-readable first.
9. **Study App safety:** server binds 127.0.0.1 with the Host/Origin guard; Run executes
   student code locally (temp dir, timeouts); `--no-run` disables it; re-import never
   deletes student data.
10. **One source of metrics:** app, agents and phone use the same formulas
    (`tools/progress.py`; TypeScript port held to it by golden parity tests).
11. **Drive sharing:** never a shared writable database; one writer per file — students
    write only their own progress files into `inbox/`, the PC writes `courses/`,
    `students/`, `teacher/`, `feedback/`. The event schema (v1) changes only on both
    sides together, with tests.
