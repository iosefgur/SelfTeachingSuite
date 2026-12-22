-- Student control over repetitions (per-subtopic snooze) and the restudy / lecture mode.
-- Student data table: never touched by the importer.
CREATE TABLE repetition_snooze (
    student_id  INTEGER NOT NULL REFERENCES students(id),
    subtopic_id TEXT NOT NULL,
    until       TEXT NOT NULL,           -- ISO date: not served as a repetition before this date
    created_at  TEXT NOT NULL,
    PRIMARY KEY (student_id, subtopic_id)
);

-- Content tables (refreshed by the importer).
ALTER TABLE lessons ADD COLUMN minutes INTEGER;
CREATE TABLE lectures (
    lesson_id TEXT PRIMARY KEY,          -- plan/lectures/L##-lecture.md belongs to lesson L##
    title     TEXT NOT NULL,
    minutes   INTEGER,
    sources   TEXT NOT NULL DEFAULT '[]',
    parts     TEXT NOT NULL DEFAULT '[]',  -- [{heading, paragraphs:[{html, text}]}]; text = spoken form (no [S###], no markdown)
    retired   INTEGER NOT NULL DEFAULT 0
);
