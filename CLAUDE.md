# Project: Research & Self-Teaching Suite

## Purpose
An agent-driven pipeline that turns any topic into a personal course:
**research → curriculum → adaptive teaching → measured progress.**
Three agents cooperate through files on disk (never through hidden memory), so
every step is inspectable, resumable and repeatable for many students.

| Agent | Role | Writes to |
|---|---|---|
| `topic-researcher` | Collects information from books (`library/`) and web sites, summarizes each source | `topics/<topic>_collection/sources/`, `index.md` |
| `topic-analyst` | Reads the collection, asks the researcher for gaps, designs the teaching plan, lessons and exams for a 7–30 day period | `topics/<topic>_collection/plan/`, `research_requests.md` |
| `topic-study-programmer` | Builds/maintains the browser Study App: imports a topic's plan into a SQLite teaching suite, serves lessons/questions/exams to the student, auto-grades closed questions, stores results and progress | `apps/studyapp/`, `topics/<topic>_collection/suite/` |
| `topic-teacher` | Teaches a student interactively (in the Study App or in chat): theory + questionnaires + exams, grades answers, tracks per-subtopic correctness, schedules repetitions | `topics/<topic>_collection/students/<student>/` (+ suite DB via `studyapp` CLI) |

Skills (in `.claude/skills/`) hold the formats and rules each agent must follow:
- `source-research`: finding, vetting and summarizing sources; the source summary template
- `curriculum-design`: subtopic map, teaching plan, lesson and exam formats, pacing for 7–30 days
- `adaptive-teaching`: the live session flow, question types, grading rubric, repetition rules
- `progress-tracking`: answer log / progress schemas and the `tools/progress.py` CLI
- `study-app`: Study App architecture, DB schema, importer, API, browser screens, grading flow, `studyapp` CLI, tests

## Folder Layout (canonical — do not invent other locations)
```
library/                         # user-supplied books/papers (PDF, EPUB→txt, MD). Read-only for agents.
apps/studyapp/                   # Study App code — generic for all topics (topic-study-programmer)
tools/progress.py                # single implementation of progress metrics (used by app and agents)
study.cmd                        # the Study App for students: double-click → browser start page → pick course → continue
topics/
  launcher.json                  # launcher memory: each student's selected courses (no progress data)
  <topic-slug>_collection/       # topic-slug: lowercase-hyphenated, e.g. graph-theory_collection
    index.md                     # source catalog + subtopic coverage matrix (researcher)
    research_requests.md         # analyst → researcher queue (open / done)
    sources/
      S001-<short-slug>.md       # one summary per book/site/paper (researcher)
    plan/
      subtopics.json             # machine-readable subtopic map (analyst) — IDs ST01, ST02…
      teaching_plan.md           # day-by-day schedule for the chosen period (analyst)
      lessons/L01-<slug>.md      # theory + examples + practice questions (analyst)
      exams/
        Q-L01.md                 # per-lesson quiz with answer key
        W1-review.md             # weekly review exam
        final.md                 # final exam
    suite/
      study.db                   # Study App database: imported content + all students' sessions/answers
      import_report.md           # import counts and content problems (topic-study-programmer)
    students/
      <student-name>/            # student-name: as given, lowercased, spaces→hyphens
        profile.md               # goals, level, preferences, schedule start date
        answers.jsonl            # EVERY graded answer, append-only (teacher via tools/progress.py)
        progress.json            # derived per-subtopic stats (tools/progress.py — never hand-edit)
        progress_report.md       # human-readable progress summary, refreshed each session
        sessions/
          YYYY-MM-DD-sNN.md      # what was taught, asked, answered, and decided
```

## Workflow / How to Run
The main session is the **orchestrator**. Subagents cannot talk to each other
directly; they hand off through files and the orchestrator relays.

1. **Research** — "Research <topic>"
   → spawn `topic-researcher` with topic, depth, and any books in `library/`.
2. **Plan** — "Build a <N>-day course on <topic>" (N between 7 and 30)
   → spawn `topic-analyst`. If it writes open items into `research_requests.md`,
     spawn `topic-researcher` to fulfil them, then re-run `topic-analyst`.
     Loop at most **3 rounds**, then plan with what exists and note gaps.
3. **Build the suite** — "Build the study app for <topic>"
   → spawn `topic-study-programmer` (`build` the first time, then
     `import <topic>` whenever `plan/` changes). Content problems in
     `suite/import_report.md` go back to `topic-analyst`.
4. **Teach** — "Teach <student> <topic>" (interactive). Two modes:
   - **App mode (default):** the student double-clicks `study.cmd` (or the
     desktop shortcut from `study.cmd --shortcut`). One app serves every course:
     the browser opens on a start page where the student picks their name, then a
     course from *Your courses* (day, lessons done, mastery, reviews due) or starts
     another one; *All courses* in a course's top bar switches course. The teacher can
     also run `python -m apps.studyapp serve --topic <slug> --open`, where the
     student enters a name to *start* or picks it to *continue*. The
     student reads lessons and answers questions/exams in the browser; the
     teacher grades open answers (`studyapp pending` / `grade`), posts
     re-teaching notes (`studyapp note`) and reviews progress (`studyapp status`).
   - **Chat mode:** the teacher presents everything in the conversation and
     logs with `tools/progress.py`.
   Teaching needs a live conversation, which a background subagent cannot
   have, so run the teacher as the main session: `claude --agent topic-teacher`
   (or load `adaptive-teaching` and follow `.claude/agents/topic-teacher.md`).
5. **Remediate** — when a student's report shows subtopics `struggling` after
   2+ sessions, spawn `topic-analyst` to write extra remedial lessons/questions
   for those subtopic IDs (and, if material is thin, a research request).

Study App (run from the project root; `pip install -r apps/studyapp/requirements.txt`):
```bash
study.cmd  [--shortcut | --student <name> --topic <slug>]  # the Study App, all courses (= python -m apps.studyapp app)
python -m apps.studyapp init-demo                                 # sample topic demo-graph-basics
python -m apps.studyapp import  --topic <slug>                    # plan/ → suite/study.db
python -m apps.studyapp serve   --topic <slug> --open             # http://127.0.0.1:8765/
python -m apps.studyapp status | pending | grade | note | export --topic <slug> ...
pytest apps/studyapp/tests                                        # must pass after any app change
```

Progress CLI (Python 3.10+, stdlib only):
```bash
python tools/progress.py log    <student_dir> --subtopic ST03 --question L02-Q4 --score 1 --difficulty 2 --type mcq --lesson L02 --session 3 --answer "..."
python tools/progress.py update <student_dir>      # recompute progress.json + progress_report.md
python tools/progress.py due    <student_dir>      # what to repeat next, highest priority first
python tools/progress.py lesson-done <student_dir> L02
```

## Critical Rules (DO NOT VIOLATE)
1. **Cite everything.** Every fact in a lesson must trace to a source ID (`[S004]`).
   No source → mark it `[unsourced]` and add a research request; never invent citations.
2. **Copyright.** Summaries are in our own words; quotes ≤ 2 sentences per source
   section, always attributed. Never copy whole chapters or pages.
3. **Every answer is logged** through `tools/progress.py log` *before* giving
   feedback that moves on. `progress.json` is derived — never edit it by hand.
4. **Repetition is driven by correctness.** The fewer answers correct on a
   subtopic, the more repetitions it gets (see `progress-tracking` skill:
   `repetitions_required = ceil(5 × (1 − recent_accuracy))`, 0 when mastered).
   Due repetitions are taught *before* new material in every session.
5. **Answer keys stay hidden** from the student until they have answered.
6. **One student folder per student**; never mix answer logs between students
   or topics.
7. **Stable IDs.** Subtopic (`ST##`), lesson (`L##`), question (`L##-Q#`, `W1-Q#`,
   `F-Q#`) and source (`S###`) IDs never change once created; add new ones
   instead of renumbering.
8. Keep files Markdown/JSON, UTF-8, readable by humans first.
9. **Study App safety.** Answer keys and grading notes never reach the
   browser before the answer (or the whole exam) is submitted. The server
   binds to `127.0.0.1` only. Re-importing content never deletes student data.
   The **Run** button executes student code locally (temp dir, timeouts,
   same-origin requests only); keep the Host/Origin guard in place, and
   `serve --no-run` turns execution off.
10. **One source of metrics.** The app records answers through
    `record_answer()`, which writes the DB *and* mirrors to the student's
    `answers.jsonl` and runs `tools/progress.py` — app, agents and reports
    always show the same numbers.
