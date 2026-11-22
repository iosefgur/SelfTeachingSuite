-- Study App initial schema. Content tables are refreshed by the importer;
-- student tables (students … hint_requests) are never touched by imports.

CREATE TABLE content_meta (
    id            INTEGER PRIMARY KEY CHECK (id = 1),
    topic         TEXT NOT NULL,
    plan_hash     TEXT NOT NULL,
    imported_at   TEXT NOT NULL,
    period_days   INTEGER NOT NULL DEFAULT 7,
    daily_minutes INTEGER NOT NULL DEFAULT 45,
    level         TEXT
);

CREATE TABLE subtopics (
    id            TEXT PRIMARY KEY,
    title         TEXT NOT NULL,
    weight        INTEGER NOT NULL DEFAULT 1,
    minutes       INTEGER,
    prerequisites TEXT NOT NULL DEFAULT '[]',
    ord           INTEGER NOT NULL DEFAULT 0,
    retired       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE lessons (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    subtopics   TEXT NOT NULL DEFAULT '[]',
    body_md     TEXT NOT NULL,
    chunks      TEXT NOT NULL DEFAULT '[]',   -- [{title, html, questions:[qid]}]
    summary_html TEXT NOT NULL DEFAULT '',
    is_remedial INTEGER NOT NULL DEFAULT 0,
    retired     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE exams (
    id        TEXT PRIMARY KEY,
    kind      TEXT NOT NULL CHECK (kind IN ('quiz','review','final','remedial')),
    title     TEXT NOT NULL,
    lesson_id TEXT,
    retired   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE plan_days (
    day       INTEGER PRIMARY KEY,
    type      TEXT NOT NULL,
    lessons   TEXT NOT NULL DEFAULT '[]',
    exam_id   TEXT,
    notes     TEXT
);

CREATE TABLE questions (
    id            TEXT PRIMARY KEY,
    lesson_id     TEXT,
    exam_id       TEXT,
    subtopic_id   TEXT NOT NULL,
    type          TEXT NOT NULL CHECK (type IN ('mcq','true-false','short','explain','exercise')),
    difficulty    INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
    prompt_md     TEXT NOT NULL,
    options       TEXT NOT NULL DEFAULT '[]',   -- [{key:'A', text:'…'}]
    accept        TEXT NOT NULL DEFAULT '[]',
    answer_key    TEXT NOT NULL,
    grading_notes TEXT NOT NULL DEFAULT '',
    hint          TEXT NOT NULL DEFAULT '',
    ord           INTEGER NOT NULL DEFAULT 0,
    retired       INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX ix_questions_subtopic ON questions(subtopic_id);
CREATE INDEX ix_questions_exam ON questions(exam_id);

CREATE TABLE students (
    id          INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    slug        TEXT NOT NULL UNIQUE,
    start_date  TEXT NOT NULL,
    profile     TEXT NOT NULL DEFAULT '{}',
    created_at  TEXT NOT NULL
);

CREATE TABLE sessions (
    id             INTEGER PRIMARY KEY,
    student_id     INTEGER NOT NULL REFERENCES students(id),
    number         INTEGER NOT NULL,
    plan_day       INTEGER NOT NULL,
    started_at     TEXT NOT NULL,
    ended_at       TEXT,
    status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','finished')),
    start_snapshot TEXT NOT NULL DEFAULT '{}',
    UNIQUE (student_id, number)
);

CREATE TABLE session_items (
    id         INTEGER PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES sessions(id),
    seq        REAL NOT NULL,
    kind       TEXT NOT NULL CHECK (kind IN ('repetition_intro','lesson_chunk','question','exam','tutor_note')),
    ref_id     TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','done','skipped')),
    origin     TEXT NOT NULL DEFAULT 'plan'   -- plan | repetition | remedial
);
CREATE INDEX ix_items_session ON session_items(session_id, seq);

CREATE TABLE exam_attempts (
    id           INTEGER PRIMARY KEY,
    student_id   INTEGER NOT NULL REFERENCES students(id),
    exam_id      TEXT NOT NULL,
    session_id   INTEGER REFERENCES sessions(id),
    started_at   TEXT NOT NULL,
    submitted_at TEXT,
    score        REAL
);

CREATE TABLE answers (
    id              INTEGER PRIMARY KEY,
    student_id      INTEGER NOT NULL REFERENCES students(id),
    session_id      INTEGER REFERENCES sessions(id),
    question_id     TEXT NOT NULL,
    subtopic_id     TEXT NOT NULL,
    exam_attempt_id INTEGER REFERENCES exam_attempts(id),
    response        TEXT NOT NULL DEFAULT '',
    hint_used       INTEGER NOT NULL DEFAULT 0,
    score           REAL,
    grader          TEXT,
    feedback        TEXT,
    answered_at     TEXT NOT NULL,
    graded_at       TEXT,
    mirrored        INTEGER NOT NULL DEFAULT 0,
    feedback_seen   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX ix_answers_student_subtopic ON answers(student_id, subtopic_id);
CREATE INDEX ix_answers_pending ON answers(score) WHERE score IS NULL;
CREATE UNIQUE INDEX ux_answers_exam_q ON answers(exam_attempt_id, question_id) WHERE exam_attempt_id IS NOT NULL;

CREATE TABLE tutor_notes (
    id          INTEGER PRIMARY KEY,
    student_id  INTEGER NOT NULL REFERENCES students(id),
    subtopic_id TEXT,
    body_md     TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    seen_at     TEXT
);

CREATE TABLE hint_requests (
    student_id  INTEGER NOT NULL REFERENCES students(id),
    session_id  INTEGER,
    question_id TEXT NOT NULL,
    requested_at TEXT NOT NULL,
    PRIMARY KEY (student_id, session_id, question_id)
);
